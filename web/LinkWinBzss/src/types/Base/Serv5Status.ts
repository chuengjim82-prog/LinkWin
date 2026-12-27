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

export interface OrderStatus extends Omit<StatusInput, 'statusi'> {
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
  statuses: OrderStatus[]
  kinds: StatusScope[]
  types: (StatusScope & { servKindId: number })[]
  items: (StatusScope & { servKindId: number })[]
}
