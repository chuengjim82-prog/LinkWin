export type Quote = {
  id: number
  statusi: number
  statuss: string
  bjCode: string
  bjName: string
  xsBjTplId: number
  customerId: number
  servKindId: number
  servTypeId: number
  servNameId?: number | null
  settType: string
  currency: string
  quoDate: string
  begDate: string
  endDate: string
  remark?: string
}
export type QuoteItem = {
  id: number
  xsBjInfoId: number
  feeItemId: number
  isPayOn: boolean
  begQty: number
  endQty: number
  price: number
  currency: string
  unit: string
  withTax: boolean
  taxRate: number
  remark?: string
}
export type InfoValues = {
  bjCode: string
  bjName: string
  customerId?: number
  xsBjTplId?: number
  servKindId?: number
  servTypeId?: number
  servNameId?: number | null
  settType: string
  currency: string
  quoDate: string
  begDate: string
  endDate: string
  statusi: number
  statuss: string
  remark?: string
}
export type Input = Omit<InfoValues, 'remark' | 'statuss'> & { remark: string | null }
