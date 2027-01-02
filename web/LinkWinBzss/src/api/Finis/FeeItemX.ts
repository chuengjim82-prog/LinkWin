import type { Choice, FeeItemX, FeeItemXInput } from '@/types/Finis/FeeItemX'
import { api } from '@/api'
import { loadAll } from '@/api/Common/LoadAll'

const path = '/bzss/api/finis/fee-item-x'
export const viewPath = path + '-view'

export function loadFees(signal: AbortSignal) {
  return loadAll<Choice>(viewPath + '/choices', {}, signal)
}
export function loadLinked(servKindId: number, signal: AbortSignal) {
  return loadAll<FeeItemXInput & { id: number }>(path, { servKindId: String(servKindId) }, signal)
}
export function saveFeeItemX(id: number, input: FeeItemXInput) {
  return api<void>(path + '/' + id, { method: 'PUT', body: JSON.stringify(input) })
}
export function createFeeItems(
  input: Omit<FeeItemXInput, 'feeItemId' | 'sortIndex'> & { feeItemIds: number[] }
) {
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
      (row.isCommon || row.servTypeIds.includes(type)) &&
      row.feeItemIsActived &&
      (purchase ? row.isBuy : row.isSale)
  )
}

function compareQuoteFees(a: FeeItemX, b: FeeItemX) {
  return (a.sortIndex ?? Infinity) - (b.sortIndex ?? Infinity) || a.id - b.id
}

// 子类专用配置优先，同一优先级按收支项目排序和主键确定唯一配置。
export function uniqueQuoteFees(rows: FeeItemX[], type: number) {
  const fees = new Map<number, FeeItemX>()
  for (const row of rows) {
    const current = fees.get(row.feeItemId)
    if (current) {
      const specific = row.servTypeIds.includes(type)
      if (
        specific !== current.servTypeIds.includes(type)
          ? !specific
          : compareQuoteFees(row, current) >= 0
      )
        continue
    }
    fees.set(row.feeItemId, row)
  }
  return [...fees.values()].sort(compareQuoteFees)
}

export const loadFeeItems = (signal: AbortSignal) => loadAll<FeeItemX>(viewPath, {}, signal)
