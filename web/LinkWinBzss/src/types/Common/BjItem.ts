export type BjItem4Dlv = {
  dlvRouteId: number
  cityStationId: number
  price: number
  remark?: string
}

export type BjItem3Qty = {
  begQty: number
  endQty: number
  price: number
  remark?: string
}

export type Pricing = { recMethod: number; priceMode: number }

export type ItemValues = Pricing & {
  feeItemId: number
  tiers: BjItem3Qty[]
  routes: BjItem4Dlv[]
  price: number
  currency: string
  unit: string
  withTax: boolean
  taxRate: number
  remark?: string
}
