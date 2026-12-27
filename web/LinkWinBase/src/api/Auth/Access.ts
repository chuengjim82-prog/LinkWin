import { apiGet, apiPut, apiDelete } from '@/api/Common/Request'
import type { ManagedApp, Member, GrantInput, SessionRow } from '@/types/Auth/Access'
const root = '/auth/app-access'
export const managedApps = (signal: AbortSignal) => apiGet<ManagedApp[]>(root, undefined, signal)
export const members = (id: number, signal: AbortSignal) =>
  apiGet<Member[]>(root + '/' + id, undefined, signal)
export const setGrant = (app: number, uid: number, input: GrantInput) =>
  apiPut<void, GrantInput>(root + '/' + app + '/users/' + uid, input)
export const setGrants = (app: number, userIds: number[], input: GrantInput) =>
  apiPut<void, GrantInput & { userIds: number[] }>(root + '/' + app + '/users', {
    ...input,
    userIds
  })
export const sessions = (signal: AbortSignal) =>
  apiGet<SessionRow[]>('/auth/session', undefined, signal)
export const disconnect = (id: string) => apiDelete<void>('/auth/session/' + encodeURIComponent(id))
