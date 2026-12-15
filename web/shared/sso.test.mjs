import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSso } from './sso.ts'

function loginPage(t) {
  const previous = { window: globalThis.window, document: globalThis.document }
  const timers = new Set()
  globalThis.window = Object.assign(new EventTarget(), {
    setInterval(fn, delay) {
      assert.equal(delay, 10000)
      timers.add(fn)
      return fn
    },
    clearInterval: fn => timers.delete(fn)
  })
  globalThis.document = new EventTarget()
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key]
      else globalThis[key] = value
    }
  })
  return { timers, tick: () => Promise.all([...timers].map(fn => fn())) }
}

for (const app of ['BASE', 'BZSS']) {
  test(app + ' 登录页仅在目标应用获授权后恢复，成功后停止轮询', async t => {
    const { tick, timers } = loginPage(t)
    let status = 401
    const calls = []
    t.mock.method(globalThis, 'fetch', async (url, init) => {
      calls.push([url, init.headers['X-LinkWin-App'], init.headers['X-LinkWin-Restore']])
      if (status) return Response.json({ code: status }, { status })
      return Response.json({ code: 0, data: { userName: 'demo', token: app, expiresIn: 600 } })
    })
    const sso = createSso(app, '')
    const restored = []
    let typing = true
    sso.watchLogin(() => !typing, login => { restored.push(login.userName) })
    await tick()
    assert.equal(calls.length, 0)
    typing = false
    await tick()
    status = 403
    await tick()
    assert.equal(sso.read(), null)
    assert.deepEqual(restored, [])
    status = 0
    window.dispatchEvent(new Event('focus'))
    document.dispatchEvent(new Event('visibilitychange'))
    await new Promise(resolve => setImmediate(resolve))
    assert.deepEqual(restored, ['demo'])
    assert.equal(sso.read().token, app)
    assert.equal(timers.size, 0)
    assert.deepEqual(calls, Array(3).fill(['/base/api/auth/refresh', app, '1']))
  })
}

test('离开登录页或开始手动登录后忽略迟到的自动恢复结果', async t => {
  const { tick } = loginPage(t)
  const sso = createSso('BASE', '')
  let resolveRefresh
  let restored = 0
  const reply = name => Response.json({ code: 0, data: { userName: name, token: name, expiresIn: 600 } })
  t.mock.method(globalThis, 'fetch', async url => url.endsWith('/login')
    ? reply('manual')
    : new Promise(resolve => { resolveRefresh = resolve }))
  for (const manual of [false, true]) {
    const stop = sso.watchLogin(() => true, () => { restored++ })
    const pending = tick()
    if (manual) await sso.login({ userName: 'manual', password: 'fixture' })
    else stop()
    resolveRefresh(reply('previous'))
    await pending
    assert.equal(restored, 0)
    assert.equal(sso.read()?.userName, manual ? 'manual' : undefined)
    stop()
  }
})

test('跨系统恢复、合并并发续期、撤销后清除内存令牌', async (t) => {
  const gateway = 'https://api.example.test'
  let loggedIn = false
  let refreshes = 0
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
  globalThis.location = { hostname: 'admin.example.test' }
  globalThis.fetch = async (url, init) => {
    assert.ok(url.startsWith(gateway + '/base/api/auth/'))
    const app = init.headers['X-LinkWin-App']
    if (url.endsWith('/apps')) {
      assert.equal(init.headers.Authorization, 'Bearer ' + app)
      return Response.json({ code: 0, data: [
        { id: 1, appsCode: 'BASE', appsName: '管理后台', webUrl: 'https://base.example.test/#/home' },
        { id: 2, appsCode: 'BZSS', appsName: '业务系统', webUrl: 'http://biz.example.test:6680/home' },
        { id: 3, appsCode: 'FINS', appsName: '财务系统', webUrl: 'https://finance.example.test/' },
        { id: 4, appsCode: 'EMPTY', webUrl: null },
        { id: 5, appsCode: 'INVALID', webUrl: 'javascript:void(0)' }
      ] })
    }
    assert.equal(init.credentials, 'include')
    assert.equal(init.method, 'POST')
    if (url.endsWith('/login')) loggedIn = true
    if (url.endsWith('/refresh')) refreshes++
    if (!loggedIn) return Response.json({ code: 401 }, { status: 401 })
    if (url.endsWith('/logout')) loggedIn = false
    return Response.json({ code: 0, data: { userName: 'demo', nickName: 'Demo', token: app, expiresIn: 60 } })
  }
  const base = createSso('BASE', gateway)
  const biz = createSso('BZSS', gateway)
  assert.equal(await base.start(), null)
  await base.login({ userName: 'demo', password: 'fixture' })
  const apps = await base.listApps()
  assert.deepEqual(apps.map(item => item.href), [
    'http://biz.example.test:6680/home',
    'https://finance.example.test/', null, null
  ])
  assert.deepEqual(apps.map(item => item.name), ['业务系统', '财务系统', 'EMPTY', 'INVALID'])
  assert.equal((await biz.start()).token, 'BZSS')
  assert.deepEqual((await biz.listApps()).map(item => item.name), ['管理后台', '财务系统', 'EMPTY', 'INVALID'])
  const previous = refreshes
  assert.deepEqual(await Promise.all([biz.token(), biz.token()]), ['BZSS', 'BZSS'])
  assert.equal(refreshes, previous + 1)
  await biz.logout()
  assert.equal(biz.read(), null)
  assert.equal(await createSso('BASE', gateway).start(), null)
})
