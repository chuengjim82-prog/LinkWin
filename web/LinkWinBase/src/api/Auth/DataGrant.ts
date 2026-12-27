import type { Member, Rule, RuleBatch, Grants } from '@/types/Auth/DataGrant'
import { apiGet, apiPost, apiDelete, apiPut } from '@/api/Common/Request'

const path = (id: number) => '/auth/data-role/' + id
export const loadGrants = (id: number, signal: AbortSignal) =>
  apiGet<Grants>(path(id) + '/grants', undefined, signal)
export function saveGrant(id: number, data: Member | Rule) {
  return apiPost<number, typeof data>(
    path(id) + ('authUserId' in data ? '/members' : '/rules'),
    data
  )
}
export const removeGrant = (id: number, data: Member | Rule) =>
  apiDelete<number>(path(id) + ('authUserId' in data ? '/members/' : '/rules/') + data.id)
export const saveRules = (id: number, data: RuleBatch) =>
  apiPut<number, RuleBatch>(path(id) + '/rules/batch', data)
