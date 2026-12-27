export type ConsigneeNoInput = {
  consigneeId?: number
  custPortId?: number
  authzNo: string
  begDate: string
  endDate: string
  authzTypei?: number
  authzExpi?: number
  remark: string | null
  isActived: boolean
}
export type Reference = { id: number; code: string; nameEn: string }
