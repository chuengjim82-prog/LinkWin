export type Template = {
  id: number
  bjCode: string
  bjName: string
  servKindId: number
  servTypeId: number
  servNameId?: number | null
  remark?: string
  isActived: boolean
}
export type TemplateItem = {
  id: number
  xsBjTplId: number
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
  servKindId?: number
  servTypeId?: number
  servNameId?: number | null
  isActived: boolean
  remark?: string
}
export type Input = Omit<InfoValues, 'remark' | 'statuss'> & { remark: string | null }
