export type PodPortInput = {
  code: string
  names: Record<string, string | null>
  countryId: number
  cityId: number
  sortIndex: number
  contact: string | null
  phone: string | null
  address: string | null
  remark: string | null
  isActived: boolean
}

export type PodPort = PodPortInput & {
  id: number
  nameLtId: number
  displayName: string
  cityNames: Record<string, string>
  names: Record<string, string>
}
