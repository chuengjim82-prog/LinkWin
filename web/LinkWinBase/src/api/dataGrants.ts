import { apiGet, apiPost, apiDelete, apiPut } from './request'

export interface Member {
  id: number
  authUserId: number
  begDate?: string | null
  endDate?: string | null
}

export interface Rule {
  id: number
  dataInfoId: number
  scopeType: number
  isActived: boolean
  remark?: string | null
  targets: { targetDataId: number; includeChildren: boolean; isActived?: boolean }[]
}

export interface Option {
  value: number
  label: string
}
export interface Resource extends Option {
  parentId: number
}
export interface RuleBatch extends Omit<Rule, 'id' | 'dataInfoId'> {
  resources: { dataInfoId: number; expectedRuleId: number }[]
}
export interface Grants {
  readOnlyReason?: string | null
  users: Option[]
  companies: Option[]
  departments: Option[]
  employees: Option[]
  resources: Resource[]
  directories: Resource[]
  members: Member[]
  rules: Rule[]
}

const path = (id: number) => '/auth/data-roles/' + id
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
