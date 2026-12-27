export type LogKind = 'login' | 'access' | 'operation' | 'exception' | 'data-change'
export interface LogQuery {
  page: number
  size: number
  start?: string
  end?: string
  traceId?: string
  userName?: string
  appsCode?: string
  keyword?: string
  requestMethod?: string
  isSuccess?: boolean
  loginOnly?: boolean
  loginSlot?: number
  timeZone?: string
}
export interface LogBucket {
  kind: LogKind
  hourOffset: number
  label?: string | null
  changeType?: string | null
  total: number
}
export type DashboardData = { buckets: LogBucket[]; recent: LogRow[] }
export type DashboardFilter = { start: string; end: string; appsCode?: string; timeZone?: string }
export interface LogRow {
  id: number
  createTime: string
  appsName?: string
  appsCode?: string
  userName?: string
  nickName?: string
  serviceName: string
  clientIp?: string
  traceId: string
  category: string
  summary?: string
  source?: string
  isSuccess?: boolean
  statusCode?: number
  elapsedMs?: number
}
export type LogDetail = Record<string, string | number | boolean | null>
