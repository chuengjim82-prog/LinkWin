import type { PermissionReport } from '@/types/Auth/Permission'
import { apiGet } from '@/api/Common/Request'

export function inspectPermissions(id: number, appId: number | undefined, signal: AbortSignal) {
  return apiGet<PermissionReport, { appId: number } | undefined>(
    '/auth/user/' + id + '/permissions',
    appId ? { appId } : undefined,
    signal
  )
}
