type Price = {
  Id: number
  FeeName: string
  Unit: string
  Currency: string
  Price: number
  PriceMode: number
  WithTax: boolean
  TaxRate: number
  Tiers: { BegQty: number; EndQty: number; Price: number }[]
  Routes: { RouteName: string; StationName?: string; Price: number }[]
}
export type Side = 'AR' | 'AP'
export type Bill = {
  Id: number
  PartyId: number
  Party: string
  Currency: string
  Amount: number
  Paid: number
}
export type OrderRow = {
  id: number
  number: string
  bill: string
  customer: string
  product: string
  stage: number
  status: number
  revision: number
  by: string
  bills: Bill[]
}
export type Page = { rights: string[]; total: number; rows: OrderRow[] }
export type Option = { Id: number; DisplayName: string }
export type Rule = {
  Id: number
  ServiceName: string
  FeeName: string
  Basis: string
  SupplierId: number | null
  Revision: number
}
export type Quote = {
  Id: number
  BjCode: string
  BjName: string
  Party: string
  BegDate: string
  EndDate: string
  SettType: string
  Currency: string
  Items: Price[]
  VersionCode: string
  Active: boolean
  Revision: number
}
export type Config = { rules: Rule[]; quotes: Quote[]; suppliers: Option[] }
export type Extra = {
  feeId: number
  partyId: number
  currency: string
  amount: number
  reason: string
}
export type InputData = {
  quotes: Record<number, number>
  routes: Record<string, number>
  changes: Record<string, { amount: number; reason: string }>
  extras: Extra[]
}
export type Line = {
  key: string
  fee: string
  subject: string
  partyId: number
  currency: string
  qty: number
  price: number
  calculated: number
  amount: number
  paid: number
  reason: string
  quoteId?: number
  code?: string
  costId?: number
  basis: string
  rateId?: number
  item?: {
    unit: string
    priceMode: number
    taxRate: number
    withTax: boolean
    routes: { id: number; routeName: string; stationName: string; price: number }[]
  }
}
export type Result = { lines: Line[]; issues: string[] }
export type Detail = {
  revision: number
  status: number
  customerId: number
  priceDate: string
  current: Result
  stored: Result | null
  input: InputData
  version: string
  suppliers: Option[]
  fees: Option[]
  profit: { Currency: string; Revenue: number; Cost: number }[]
  quotes: {
    id: number
    partyId: number
    party: string
    code: string
    name: string
    sett: string
    currency: string
  }[]
  history: { action: string; reason: string; by: string; time: string }[]
}
