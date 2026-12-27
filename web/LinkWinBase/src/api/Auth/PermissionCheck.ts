import type { PermissionReport } from '@/types/Auth/PermissionCheck'
import { apiGet } from '@/api/Common/Request'

export const checkPermissions = (signal: AbortSignal) =>
  apiGet<PermissionReport>('/auth/crud-info/check', undefined, signal)
