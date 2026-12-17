import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createServer } from 'vite'

const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false, ws: false }
})
after(() => server.close())
const { period, summarize, logPath } = await server.ssrLoadModule('/src/pages/Home/stats.ts')
const range = period(7, ['2026-12-01', '2026-12-07'])
test('无数据时保留五张统计卡和完整时段', () => {
  const s = summarize([], range)
  assert.deepEqual(
    s.cards.map((c) => c.total),
    [0, 0, 0, 0, 0]
  )
  assert.equal(s.labels.length, 7)
  assert.equal(s.heat.flat().length, 168)
  assert.deepEqual(s.loginInterval(0), {
    start: range.start,
    end: new Date(Date.parse(range.start) + 3600000).toISOString()
  })
})
test('按应用和时间汇总，按数据表合并删除和逻辑删除', () => {
  const s = summarize(
    [
      { kind: 'access', label: 'BASE', hourOffset: 24, total: 2 },
      { kind: 'access', label: 'BZSS', hourOffset: 24, total: 5 },
      { kind: 'data-change', label: 'Users', hourOffset: 0, changeType: 'Delete', total: 3 },
      { kind: 'data-change', label: 'Users', hourOffset: 0, changeType: 'SoftDelete', total: 4 }
    ],
    range
  )
  assert.equal(s.cards[1].values[1], 7)
  assert.equal(s.access.get('BZSS')[1], 5)
  assert.deepEqual(s.changes[0].values, [0, 0, 7, 0])
  assert.equal(s.interval(6).end, range.end)
})
test('热力图跨周合并，跳转保留登录类型、时段和应用', () => {
  const filter = { ...period(30, ['2026-12-01', '2026-12-30']), appsCode: 'BASE' }
  const s = summarize(
    [9, 177].map((hourOffset) => ({ kind: 'login', hourOffset, total: 3 })),
    filter
  )
  assert.equal(s.heat[0][9], 6)
  const url = new URL(logPath('login', filter, s.loginInterval(9)), 'http://localhost')
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    ...filter,
    loginSlot: '9',
    loginOnly: 'true'
  })
})
test('单日按小时分组，异常长尾合并保留总数', () => {
  const s = summarize(
    Array.from({ length: 10 }, (_, i) => ({
      kind: 'exception',
      label: String(i),
      hourOffset: 23,
      total: i + 1
    })),
    period(1)
  )
  assert.equal(s.labels.length, 24)
  assert.equal(s.cards[3].values[23], 55)
  assert.equal(s.rose.length, 7)
  assert.equal(s.rose.at(-1).value, 10)
})
