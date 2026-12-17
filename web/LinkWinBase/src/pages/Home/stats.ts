import dayjs from 'dayjs'
import type { LogBucket, LogKind, DashboardFilter } from '@/api/logs'

export const metrics = [
  ['login', '登录次数', '#10ad89'],
  ['access', '访问次数', '#4673ef'],
  ['operation', '操作次数', '#9065df'],
  ['exception', '异常次数', '#ee5962'],
  ['data-change', '数据变更', '#ed962a']
] as const
export function period(days: number, custom?: [string, string]) {
  const start = custom
    ? dayjs(custom[0])
    : dayjs()
        .startOf('day')
        .subtract(days - 1, 'day')
  const end = (custom ? dayjs(custom[1]) : dayjs()).startOf('day').add(1, 'day')
  return { start: start.toISOString(), end: end.toISOString() }
}
export function summarize(rows: LogBucket[], filter: DashboardFilter) {
  const start = dayjs(filter.start)
  const days = dayjs(filter.end).diff(start, 'day')
  const hourly = days === 1
  const labels = Array.from({ length: hourly ? 24 : days }, (_, i) =>
    hourly ? String(i).padStart(2, '0') + ':00' : start.add(i, 'day').format('MM/DD')
  )
  const zero = () => labels.map(() => 0)
  const cards = metrics.map(([kind, title, color]) => {
    const values = zero()
    let total = 0
    for (const r of rows)
      if (r.kind === kind) {
        const i = hourly ? r.hourOffset : Math.floor(r.hourOffset / 24)
        values[i] = (values[i] ?? 0) + r.total
        total += r.total
      }
    return { kind, title, color, total, values }
  })
  const access = new Map<string, number[]>()
  const heat = Array.from({ length: Math.min(days, 7) }, () => Array<number>(24).fill(0))
  const weekdays = heat.map((_, i) => '周' + '日一二三四五六'[start.add(i, 'day').day()])
  const counts = (kind: LogKind) => {
    const map = new Map<string, number>()
    for (const row of rows)
      if (row.kind === kind) {
        const name = row.label || '未分类'
        map.set(name, (map.get(name) ?? 0) + row.total)
      }
    return [...map].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
  }
  const changes = counts('data-change')
    .slice(0, 10)
    .map(({ name }) => ({ name, values: [0, 0, 0, 0] }))
  for (const r of rows) {
    if (r.kind === 'access') {
      const key = r.label || ''
      const values = access.get(key) ?? zero()
      const i = hourly ? r.hourOffset : Math.floor(r.hourOffset / 24)
      values[i] = (values[i] ?? 0) + r.total
      access.set(key, values)
    } else if (r.kind === 'login') {
      const row = heat[Math.floor(r.hourOffset / 24) % 7]
      const h = r.hourOffset % 24
      if (row) row[h] = (row[h] ?? 0) + r.total
    } else if (r.kind === 'data-change') {
      const item = changes.find((x) => x.name === (r.label || '未分类'))
      const i =
        r.changeType === 'Create'
          ? 0
          : r.changeType === 'Update'
            ? 1
            : ['Delete', 'SoftDelete'].includes(r.changeType ?? '')
              ? 2
              : 3
      if (item) item.values[i] = (item.values[i] ?? 0) + r.total
    }
  }
  const exceptions = counts('exception')
  const rose =
    exceptions.length > 7
      ? [
          ...exceptions.slice(0, 6),
          { name: '其他', value: exceptions.slice(6).reduce((n, x) => n + x.value, 0) }
        ]
      : exceptions
  function interval(index: number) {
    const unit = hourly ? 'hour' : 'day'
    const from = start.add(index, unit)
    return { start: from.toISOString(), end: from.add(1, unit).toISOString() }
  }
  function loginInterval(index: number): Record<string, string> {
    if (Math.floor(index / 24) + 7 < days) return { loginSlot: String(index) }
    const from = start.add(index, 'hour')
    return { start: from.toISOString(), end: from.add(1, 'hour').toISOString() }
  }
  return {
    cards,
    labels,
    access,
    heat,
    weekdays,
    changes,
    rose,
    modules: counts('operation'),
    interval,
    loginInterval
  }
}
export function logPath(
  kind: LogKind,
  filter: DashboardFilter,
  extra: Record<string, string> = {}
) {
  const params = new URLSearchParams({ ...filter, ...extra })
  if (kind === 'login') params.set('loginOnly', 'true')
  return '/logs/' + kind + '?' + params.toString()
}
