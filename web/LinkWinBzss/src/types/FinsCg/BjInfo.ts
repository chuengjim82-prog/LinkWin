import type { ItemValues } from '@/types/Common/BjItem'

export type PurchaseQuote = {
  id: number
  bjCode: string
  bjName: string
  supplierId: number
  cgBjTplId: number
  servKindId: number
  servTypeId: number
  servNameId?: number | null
  settType: string
  currency: string
  quoDate: string
  begDate: string
  endDate: string
  statusi: number
  statuss: string
  remark?: string | null
}

export type QuoteInfoValues = Omit<
  PurchaseQuote,
  'id' | 'supplierId' | 'cgBjTplId' | 'servKindId' | 'servTypeId' | 'remark'
> & {
  supplierId?: number
  cgBjTplId?: number
  servKindId?: number
  servTypeId?: number
  remark?: string
}

export type PurchaseQuoteItem = ItemValues & { id: number; cgBjInfoId: number }
