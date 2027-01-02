export const fields: Record<string, string[]> = {
  Journal: [],
  Transfer: ['accountId', 'targetId', 'amount', 'businessDate', 'evidence'],
  Exchange: ['accountId', 'targetId', 'amount', 'received', 'businessDate', 'evidence'],
  Other: ['accountId', 'itemId', 'amount', 'businessDate', 'evidence'],
  Inventory: ['accountId', 'amount', 'businessDate', 'evidence']
}
export type Entry = {
  id: number
  account: string
  currency: string
  kind: string
  [key: string]: string | number | null
}
export type Input = {
  accountId?: number
  targetId?: number
  itemId?: number
  amount?: string
  received?: string
  businessDate?: string
  evidence?: string
}
