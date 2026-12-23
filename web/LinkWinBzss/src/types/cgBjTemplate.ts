import type { ItemValues } from './bjItems'

export type PurchaseTemplate = {
  id: number
  bjCode: string
  bjName: string
  servKindId: number
  servTypeId: number
  remark?: string | null
  isActived: boolean
}

export type PurchaseTemplateItem = ItemValues & { id: number; cgBjTplId: number }
