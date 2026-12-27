import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSso } from '../../shared/sso.ts'
import {
  formatInstant,
  wallToUtc,
  offsetLabel,
  currentZone,
  browserZone,
  setZonePreference
} from '../../shared/timeZone.ts'

test('无后缀的 SQL 时间、Z 和显式偏移表示同一时刻，日期不偏移', () => {
  for (const value of [
    '2026-12-27 10:52:49',
    '2026-12-27T10:52:49.123Z',
    '2026-12-27T13:52:49+03:00'
  ]) {
    assert.equal(formatInstant(value, 'Asia/Shanghai'), '2026-12-27 18:52:49')
    assert.equal(formatInstant(value, 'Asia/Riyadh'), '2026-12-27 13:52:49')
  }
  assert.equal(formatInstant('2026-12-27', 'America/New_York'), '2026-12-27')
  assert.equal(formatInstant('2026-12-31T23:59:59', 'Asia/Dubai'), '2027-01-01 03:59:59')
  setZonePreference('Invalid/Zone')
  assert.equal(currentZone(), browserZone())
})

test('夏令时重叠、缺口和非整小时偏移', () => {
  assert.equal(wallToUtc('2026-03-08 02:15:00', 'America/New_York'), '2026-03-08T07:15:00.000Z')
  assert.equal(wallToUtc('2026-11-01 01:30:00', 'America/New_York'), '2026-11-01T05:30:00.000Z')
  assert.equal(wallToUtc('2026-04-01 00:00:00.123', 'Asia/Kathmandu'), '2026-03-31T18:15:00.123Z')
  assert.equal(offsetLabel('Asia/Kathmandu'), 'UTC+5:45')
  assert.equal(offsetLabel('Europe/London', Date.parse('2026-07-01')), 'UTC+1')
  assert.equal(offsetLabel('Europe/London', Date.parse('2026-01-01')), 'UTC+0')
})

for (const app of ['BASE', 'BZSS']) {
  test(app + ' 保存个人时区，失败保留旧值，跟随系统提交 null', async (t) => {
    const session = createSso(app, 'https://example.test')
    const sent = []
    t.mock.method(globalThis, 'fetch', async (url, init) => {
      assert.equal(init.headers['X-LinkWin-App'], app)
      const ok = (data) => Response.json({ code: 0, data })
      if (url.endsWith('/login'))
        return ok({ userName: 'test', token: 'mock', expiresIn: 900, timeZone: 'UTC' })
      assert.equal(init.headers.Authorization, 'Bearer mock')
      if (url.endsWith('/time-zones')) {
        assert.equal(init.method, 'GET')
        return ok([{ code: 'UTC', name: '协调世界时' }])
      }
      assert.ok(url.endsWith('/time-zone'))
      assert.equal(init.method, 'PUT')
      const { timeZone } = JSON.parse(init.body)
      sent.push(timeZone)
      return timeZone === 'unknown' ? Response.json({ code: 400 }) : ok(null)
    })
    await session.login({ userName: 'test', password: 'mock' })
    assert.equal(session.read().timeZone, 'UTC')
    assert.equal((await session.timeZones())[0].code, 'UTC')
    await session.setTimeZone('Asia/Riyadh')
    await assert.rejects(session.setTimeZone('unknown'))
    assert.equal(session.read().timeZone, 'Asia/Riyadh')
    await session.setTimeZone(null)
    assert.equal(session.read().timeZone, null)
    assert.deepEqual(sent, ['Asia/Riyadh', 'unknown', null])
  })
}
