import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSso } from './sso.ts'

test('跨系统恢复、合并并发续期、撤销后清除内存令牌', async (t) => {
  const gateway = 'https://api.example.test'
  let loggedIn = false
  let refreshes = 0
  let switched
  const saved = new Map()
  for (const key of ['window', 'document', 'location', 'fetch']) saved.set(key, globalThis[key])
  t.after(() => {
    for (const [key, value] of saved) {
      if (value === undefined) delete globalThis[key]
      else globalThis[key] = value
    }
  })
  const noop = () => {}
  globalThis.document = { addEventListener: noop }
  globalThis.window = { setInterval: noop, addEventListener: noop }
  globalThis.location = { hostname: 'admin.example.test', assign: url => { switched = url } }
  globalThis.fetch = async (url, init) => {
    assert.ok(url.startsWith(gateway + '/base/api/auth/'))
    const app = init.headers['X-LinkWin-App']
    if (url.endsWith('/apps')) {
      assert.equal(init.headers.Authorization, 'Bearer BASE')
      return Response.json({ code: 0, data: [{ appsCode: 'BZSS' }] })
    }
    assert.equal(init.credentials, 'include')
    assert.equal(init.method, 'POST')
    if (url.endsWith('/login')) loggedIn = true
    if (url.endsWith('/refresh')) refreshes++
    if (!loggedIn) return Response.json({ code: 401 }, { status: 401 })
    if (url.endsWith('/logout')) loggedIn = false
    return Response.json({ code: 0, data: { userName: 'demo', nickName: 'Demo', token: app, expiresIn: 60 } })
  }
  const base = createSso('BASE', gateway, 'https://biz.example.test')
  const biz = createSso('BZSS', gateway)
  assert.equal(await base.start(), null)
  await base.login({ userName: 'demo', password: 'fixture' })
  await base.switchApp()
  assert.equal(switched, 'https://biz.example.test/')
  assert.equal((await biz.start()).token, 'BZSS')
  const previous = refreshes
  assert.deepEqual(await Promise.all([biz.token(), biz.token()]), ['BZSS', 'BZSS'])
  assert.equal(refreshes, previous + 1)
  await biz.logout()
  assert.equal(biz.read(), null)
  assert.equal(await createSso('BASE', gateway).start(), null)
})
