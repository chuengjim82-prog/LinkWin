import type {
  LogKind,
  LogQuery,
  DashboardData,
  DashboardFilter,
  LogRow,
  LogDetail
} from '@/types/Logs/Log'
import { apiGet } from '@/api/Common/Request'

export const logTitles = {
  login: '登录日志',
  access: '访问日志',
  operation: '操作日志',
  exception: '异常日志',
  'data-change': '数据变更日志'
} satisfies Record<LogKind, string>

export function loadDashboard(filter: DashboardFilter, signal?: AbortSignal) {
  return apiGet<DashboardData, DashboardFilter>('/logs/dashboard', filter, signal)
}
export function logApplications() {
  return apiGet<{ appsCode: string; appsName: string }[]>('/auth/apps')
}

export function listLogs(kind: LogKind, query: LogQuery) {
  return apiGet<{ total: number; items: LogRow[] }, LogQuery>('/logs/' + kind, query)
}
export function getLog(kind: LogKind, id: number) {
  return apiGet<LogDetail>('/logs/' + kind + '/' + id)
}
