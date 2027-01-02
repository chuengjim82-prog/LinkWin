export type DlvStationInput = {
  dlvRouteId: number
  cityStationId: number
  sortIndex: number
  isActived: boolean
  remark: string | null
}

export type DeliveryOption = {
  id: number
  code?: string | null
  cityNames?: Record<string, string> | null
  displayName: string
  names: Record<string, string>
}

export type DlvStation = DlvStationInput & {
  id: number
  route: DeliveryOption | null
  station: DeliveryOption | null
}
