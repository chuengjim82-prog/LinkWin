export type CustPortInput = {
  num: number
  code: string
  names: Record<string, string | null>
  countryId: number
  portType: string
  sortIndex: number
  contact: string | null
  phone: string | null
  address: string | null
  remark: string | null
  isActived: boolean
}

export type CustPort = CustPortInput & {
  id: number
  nameLtId: number
  displayName: string
  names: Record<string, string>
}
