import { apiGet } from './request'

interface Application {
  id: number
  code: string
  name: string
  status: string
  allowed: boolean
}
export interface Menu {
  id: number
  menuName: string
  menuUrl: string
  deniedActions: string[]
  children: Menu[]
}
interface Rule {
  resource: string
  scope: number
  enabled: boolean
  target?: number | null
  children: boolean
}
interface Role {
  data: boolean
  code: string
  name: string
  status: string
  start?: string | null
  end?: string | null
  rules: Rule[]
}
interface Feature {
  code: string
  name: string
  granted: boolean
  resourceCode?: string | null
  sources: { code: string; status: string }[]
  routes: { method: string; path: string; action: string; allowed: boolean }[]
}
interface Scope {
  code: string
  name: string
  resourceCode?: string | null
  allowed: boolean
  reason: string
  labels: string[]
}
export interface PermissionReport {
  apps: Application[]
  selected: number
  local: boolean
  menus: Menu[]
  roles: Role[]
  scopes: Scope[]
  features: Feature[]
}
export function inspectPermissions(id: number, appId: number | undefined, signal: AbortSignal) {
  return apiGet<PermissionReport, { appId: number } | undefined>(
    '/auth/users/' + id + '/permissions',
    appId ? { appId } : undefined,
    signal
  )
}
