export type Kind = { id: number; code: string; displayName: string }
export type Currency = { code: string; displayName: string; isDeleted?: boolean }
export type Serv2Type = { id: number; displayName: string; servKindId: number; isActived: boolean }
export type Serv3Name = Serv2Type & { isBuy: boolean; isSale: boolean }
export type TemplateOption = {
  id: number
  bjCode: string
  bjName: string
  servKindId: number
  servTypeId: number
  servNameId?: number | null
}

export type QuoteFilters = {
  bjName?: string
  keyword?: string
  creatorNic?: string
  remark?: string
  customerId?: number
  xsBjTplId?: number
  supplierId?: number
  servKindId?: number
  servTypeId?: number
  settType?: string
  currency?: string
  cgBjTplId?: number
}
export type QuoteQuery = QuoteFilters & {
  page: number
  size: number
  bjCodes?: string[]
  isActived?: boolean
  createdFrom?: string
  createdTo?: string
  statusi?: number
  quoDateFrom?: string
  quoDateTo?: string
  validFrom?: string
  validTo?: string
}
