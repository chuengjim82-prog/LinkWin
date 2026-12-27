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
