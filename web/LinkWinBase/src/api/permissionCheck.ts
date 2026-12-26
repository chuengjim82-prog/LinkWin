import { apiGet } from './request'

export interface PermissionReport {
  apps: string[]
  issues: { app: string; kind: string; target: string }[]
}

export const checkPermissions = (signal: AbortSignal) =>
  apiGet<PermissionReport>('/auth/crud-infos/check', undefined, signal)
