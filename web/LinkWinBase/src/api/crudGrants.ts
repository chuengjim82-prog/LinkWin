import { apiGet, apiPut } from './request'

export interface Member {
  userId: number
  begDate: string | null
  endDate: string | null
}
export interface Feature {
  id: number
  parentId: number
  code: string
  name: string
}
export interface RoleGrants {
  readOnlyReason?: string | null
  assignable?: number[] | null
  version: string
  isActived: boolean
  features: Feature[]
  menus: {
    id: number
    parentId: number
    name: string
    featureId: number
    isHided: boolean
    allowAny: boolean
  }[]
  users: { id: number; label: string; enabled: boolean }[]
  members: Member[]
  selected: number[]
}
export interface Changes {
  version: string
  add: number[]
  remove: number[]
  members: Member[]
  removeUsers: number[]
}
const path = (id: number) => '/auth/crud-roles/' + id + '/grants'
export const loadGrants = (id: number, signal: AbortSignal) =>
  apiGet<RoleGrants>(path(id), undefined, signal)
export const saveGrants = (id: number, data: Changes) => apiPut<number, Changes>(path(id), data)
