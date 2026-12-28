export type PriceTier = {
  begQty: number
  endQty: number
  price: number
  remark?: string
}

export type Pricing = { recMethod: number; priceMode: number }

export type ItemValues = Pricing & {
  feeItemId: number
  tiers: PriceTier[]
  price: number
  currency: string
  unit: string
  withTax: boolean
  taxRate: number
  remark?: string
}
