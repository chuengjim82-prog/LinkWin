export interface Application {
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
  isExpand?: boolean | null
  deniedActions: string[]
  children: Menu[]
}
export interface Rule {
  resource: string
  scope: number
  enabled: boolean
  target?: number | null
  children: boolean
}
export interface Role {
  data: boolean
  code: string
  name: string
  status: string
  start?: string | null
  end?: string | null
  rules: Rule[]
}
export interface Feature {
  code: string
  name: string
  granted: boolean
  resourceCode?: string | null
  sources: { code: string; status: string }[]
  routes: { method: string; path: string; action: string; allowed: boolean }[]
}
export interface Scope {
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
