import { api } from '@/api'
import { loadAll } from './loadAll'
import type { FeeItem } from '@/components/useFeeName'
import type { FeeItemX, FeeItemXInput } from '@/types/feeItemX'

const path = '/bzss/api/finis/fee-item-x'
export const viewPath = path + '-view'
export type Choice = FeeItem &
  Pick<FeeItemX, 'feeUnitDisplayName' | 'feeUnitNames' | 'isSale' | 'isBuy'> & {
    isActived: boolean
  }
export type BaseService = FeeItem & { isActived: boolean; code: string; servKindId: number }
export function loadBaseServices(servKindId: number, signal: AbortSignal) {
  return loadAll<BaseService>(
    '/bzss/api/base/serv4-item',
    { servKindId: String(servKindId) },
    signal
  )
}
export function loadFees(signal: AbortSignal) {
  return loadAll<Choice>(viewPath + '/choices', {}, signal)
}
export function loadLinked(servKindId: number, servTypeId: number, signal: AbortSignal) {
  return loadAll<FeeItemXInput & { id: number }>(
    path,
    { servKindId: String(servKindId), servTypeId: String(servTypeId) },
    signal
  )
}
export function saveFeeItemX(id: number, input: FeeItemXInput) {
  return api<void>(path + '/' + id, { method: 'PUT', body: JSON.stringify(input) })
}
export function createFeeItems(input: Omit<FeeItemXInput, 'feeItemId'> & { feeItemIds: number[] }) {
  return api<number[]>(path + '/batch', { method: 'POST', body: JSON.stringify(input) })
}
export function deleteFeeItemX(id: number) {
  return api<void>(path + '/' + id, { method: 'DELETE' })
}

export async function loadQuoteFees(
  kind: number,
  type: number,
  productId: number,
  purchase: boolean,
  signal: AbortSignal
) {
  if (!productId) return []
  const rows = await loadAll<FeeItemX>(
    viewPath,
    {
      servKindId: String(kind),
      servTypeId: String(type),
      servNameId: String(productId),
      quoteSide: purchase ? 'buy' : 'sale'
    },
    signal
  )
  return rows.filter(
    (row) =>
      row.servItemId > 0 &&
      row.servKindId === kind &&
      (row.servTypeId === 0 || row.servTypeId === type) &&
      row.feeItemIsActived &&
      (purchase ? row.isBuy : row.isSale)
  )
}

// 同一费用可关联多个基础服务，先选服务再去重，优先显示当前业务子类。
export function uniqueQuoteFees(rows: FeeItemX[], type: number) {
  const fees = new Map<number, FeeItemX>()
  for (const row of rows) {
    if (!fees.has(row.feeItemId) || row.servTypeId === type) fees.set(row.feeItemId, row)
  }
  return [...fees.values()].sort((a, b) => a.sortIndex - b.sortIndex || a.id - b.id)
}
