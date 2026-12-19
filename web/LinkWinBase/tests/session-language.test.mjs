import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSso } from '../../shared/sso.ts'

for (const app of ['BASE', 'BZSS']) {
  test(app + ' 会话保留语言，个人偏好只提交语言 ID，旧响应不能覆盖新会话', async (t) => {
    const session = createSso(app, 'https://example.test')
    const english = { language: 8, langCode: 'en', langName: 'English', isFromRtl: false }
    const arabic = { language: 11, langCode: 'ar', langName: 'العربية', isFromRtl: true }
    let finish
    const sent = []
    t.mock.method(globalThis, 'fetch', async (url, options) => {
      assert.equal(options.headers['X-LinkWin-App'], app)
      const response = (data) => Response.json({ code: 0, data })
      if (url.endsWith('/login'))
        return response({
          ...english,
          userName: 'demo',
          nickName: '用户',
          token: 'mock',
          expiresIn: 900
        })
      assert.equal(options.headers.Authorization, 'Bearer mock')
      if (url.endsWith('/languages')) return response([english, arabic])
      assert.equal(options.method, 'PUT')
      assert.ok(url.endsWith('/language'))
      const body = JSON.parse(options.body)
      sent.push(body)
      if (sent.length === 3)
        return new Promise((resolve) => {
          finish = () => resolve(response(arabic))
        })
      return response(body.language === null ? english : arabic)
    })
    const login = () => session.login({ userName: 'demo', password: 'mock' })
    await login()
    assert.equal(session.read().langCode, 'en')
    assert.equal((await session.languages()).length, 2)
    await session.setLanguage(11)
    assert.equal(session.read().isFromRtl, true)
    await session.setLanguage(null)
    assert.equal(session.read().language, 8)
    assert.deepEqual(sent, [{ language: 11 }, { language: null }])
    const stale = session.setLanguage(11)
    await new Promise((resolve) => setImmediate(resolve))
    await login()
    finish()
    await assert.rejects(stale, /会话已变化/)
    assert.equal(session.read().langCode, 'en')
  })
}
