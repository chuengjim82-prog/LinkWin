export interface ServiceStatusFields {
  servStatusId: number | null
  servStatusCode?: string | null
  servStatusDisplayName?: string | null
  servStatusNames?: Record<string, string>
}

export interface StatusInput {
  servKindId: number | null
  servTypeId: number | null
  servItemId: number
  parentId: number
  nxStatusiY: number
  nxStatusiN: number
  canCancel: boolean
  statusLevel: number
  objectType: number
  statusi: number
  statuss: string
  names: Record<string, string>
  disColor: string | null
  sortIndex: number
  isVisibled: boolean
  isFinished: boolean
  isActived: boolean
  remark: string | null
}

export interface Serv6Status extends Omit<StatusInput, 'statusi'> {
  statusi: number | null
  id: number
  nameLtId: number
  displayName: string
}

export interface StatusScope {
  names?: Record<string, string | null>
  id: number
  code: string
  displayName: string
  isActived: boolean
}
export interface StatusOptions {
  statuses: Serv6Status[]
  kinds: StatusScope[]
  types: (StatusScope & { servKindId: number })[]
  items: (StatusScope & { servKindId: number })[]
}
