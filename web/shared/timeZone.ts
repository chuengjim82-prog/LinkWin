// 只有时间点使用此工具。生日、有效期、业务日期等日历值不做时区换算。
const formatters = new Map<string, Intl.DateTimeFormat>()
let activeZone = browserZone()

function formatter(zone: string) {
  let result = formatters.get(zone)
  if (!result) {
    result = new Intl.DateTimeFormat('en-CA', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
    formatters.set(zone, result)
  }
  return result
}

export function supportedZone(zone: string) {
  try {
    formatter(zone)
    return true
  } catch {
    return false
  }
}

export function browserZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
}

export function setZonePreference(zone?: string | null) {
  activeZone = zone && supportedZone(zone) ? zone : browserZone()
}

export function currentZone() {
  return activeZone
}

// SQL datetime/datetime2 经 JSON 序列化可能没有 Z。有显式偏移的响应保留其原始含义。
export function utcInstant(value: string | Date | number) {
  if (typeof value !== 'string') return new Date(value)
  const iso = value.trim().replace(' ', 'T')
  return new Date(iso.includes('T') && !/(?:Z|[+-]\d\d:?\d\d)$/i.test(iso) ? iso + 'Z' : iso)
}

function parts(date: Date, zone: string) {
  const fields = Object.fromEntries(
    formatter(zone)
      .formatToParts(date)
      .map((p) => [p.type, p.value])
  )
  return (
    fields.year +
    '-' +
    fields.month +
    '-' +
    fields.day +
    ' ' +
    fields.hour +
    ':' +
    fields.minute +
    ':' +
    fields.second
  )
}

export function formatInstant(value?: string | Date | number | null, zone = currentZone()) {
  if (value == null || value === '') return ''
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const date = utcInstant(value)
  return Number.isNaN(date.getTime()) ? String(value) : parts(date, zone)
}

function offset(ms: number, zone: string) {
  return utcInstant(parts(new Date(ms), zone)).getTime() - Math.floor(ms / 1000) * 1000
}

export function offsetLabel(zone: string, ms = Date.now()) {
  const minutes = Math.round(offset(ms, zone) / 60000)
  const fraction = Math.abs(minutes) % 60
  return (
    'UTC' +
    (minutes < 0 ? '-' : '+') +
    Math.floor(Math.abs(minutes) / 60) +
    (fraction ? ':' + String(fraction).padStart(2, '0') : '')
  )
}

// 将用户输入的当地钟面时间转回 UTC。重复小时取第一次，跳过的小时按跳变幅度顺延。
export function wallToUtc(wall: string, zone = currentZone()) {
  const ms = utcInstant(wall).getTime()
  const before = offset(ms - 36 * 3600000, zone)
  const after = offset(ms + 36 * 3600000, zone)
  for (const delta of [before, after]) {
    if (offset(ms - delta, zone) === delta) return new Date(ms - delta).toISOString()
  }
  return new Date(ms - before).toISOString()
}
