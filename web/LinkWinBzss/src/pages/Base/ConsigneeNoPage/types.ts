export type Row = {
  id: number
  consigneeId: number
  consigneeName?: string | null
  custPortId: number
  custPortName?: string | null
  authzNo: string
  begDate: string
  endDate: string
  authzTypei: number
  authzTypes: string
  authzExpi: number
  authzExps: string
  formFileId?: number | null
  fileNameO?: string | null
  remark?: string | null
  isActived: boolean
}
