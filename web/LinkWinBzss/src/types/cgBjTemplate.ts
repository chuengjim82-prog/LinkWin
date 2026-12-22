export type PurchaseTemplate = {
  id: number
  bjCode: string
  bjName: string
  servKindId: number
  servTypeId: number
  remark?: string | null
  isActived: boolean
}

export type ItemValues = {
  servNameId: number
  feeItemId: number
  isPayOn: boolean
  begQty: number
  endQty: number
  price: number
  currency: number
  unit: string
  withTax: boolean
  taxRate: number
  remark?: string
}

export type PurchaseTemplateItem = ItemValues & { id: number; cgBjTplId: number }
