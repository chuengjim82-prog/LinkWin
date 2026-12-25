import { apiGet, apiPut, apiDelete } from './request'
import type { ManagedApp, Member, GrantInput, SessionRow } from '@/types/access'
const root = '/auth/access/'
export const managedApps = (signal: AbortSignal) =>
  apiGet<ManagedApp[]>(root + 'apps', undefined, signal)
export const members = (id: number, signal: AbortSignal) =>
  apiGet<Member[]>(root + 'apps/' + id, undefined, signal)
export const setGrant = (app: number, uid: number, input: GrantInput) =>
  apiPut<void, GrantInput>(root + 'apps/' + app + '/users/' + uid, input)
export const sessions = (signal: AbortSignal) =>
  apiGet<SessionRow[]>(root + 'sessions', undefined, signal)
export const disconnect = (id: string) =>
  apiDelete<void>(root + 'sessions/' + encodeURIComponent(id))
