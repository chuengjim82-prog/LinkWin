import { apiGet } from './request'

export const logTitles = {
  login: '登录日志',
  access: '访问日志',
  operation: '操作日志',
  exception: '异常日志',
  'data-change': '数据变更日志'
}
export type LogKind = keyof typeof logTitles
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
}
export interface LogBucket {
  kind: LogKind
  hourOffset: number
  label?: string | null
  changeType?: string | null
  total: number
}
export type DashboardData = { buckets: LogBucket[]; recent: LogRow[] }
export type DashboardFilter = { start: string; end: string; appsCode?: string }
export function loadDashboard(filter: DashboardFilter, signal?: AbortSignal) {
  return apiGet<DashboardData, DashboardFilter>('/logs/dashboard', filter, signal)
}
export function logApplications() {
  return apiGet<{ appsCode: string; appsName: string }[]>('/auth/apps')
}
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
export function listLogs(kind: LogKind, query: LogQuery) {
  return apiGet<{ total: number; items: LogRow[] }, LogQuery>('/logs/' + kind, query)
}
export function getLog(kind: LogKind, id: number) {
  return apiGet<LogDetail>('/logs/' + kind + '/' + id)
}
