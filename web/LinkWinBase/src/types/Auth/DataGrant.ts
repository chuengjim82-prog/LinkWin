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
