export type DlvRouteInput = {
  code: string
  names: Record<string, string | null>
  countryId: number
  podPortId: number
  destCityId: number
  sortIndex: number
  remark: string | null
  isActived: boolean
}

export type DlvRoute = DlvRouteInput & {
  id: number
  nameLtId: number
  displayName: string
  podPortCode?: string | null
  podPortNames: Record<string, string>
  destCityNames: Record<string, string>
  names: Record<string, string>
}

export type DlvRoutePort = {
  id: number
  code: string
  displayName: string
  names: Record<string, string>
}
