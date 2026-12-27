import type { RoleGrants, Changes } from '@/types/Auth/CrudGrant'
import { apiGet, apiPut } from '@/api/Common/Request'

const path = (id: number) => '/auth/crud-role/' + id + '/grants'
export const loadGrants = (id: number, signal: AbortSignal) =>
  apiGet<RoleGrants>(path(id), undefined, signal)
export const saveGrants = (id: number, data: Changes) => apiPut<number, Changes>(path(id), data)
