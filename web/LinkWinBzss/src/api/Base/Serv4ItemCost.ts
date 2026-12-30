import { api } from '@/api'
import { loadAll } from '@/api/Common/LoadAll'
import type { Choice, FeeItemX } from '@/types/Finis/FeeItemX'
import { viewPath } from '@/api/Finis/FeeItemX'

const path = '/bzss/api/base/serv4-item-cost'
type Scope = { servKindId: number; servItemId: number }

export function hasCostName(row: FeeItemX) {
  return (
    !!row.feeItemDisplayName?.trim() ||
    Object.values(row.feeItemNames ?? {}).some((name) => name?.trim())
  )
}

export async function availableCosts({ servKindId, servItemId }: Scope, signal: AbortSignal) {
  const filter = { servKindId: String(servKindId), servItemId: String(servItemId) }
  const [rows, linked] = await Promise.all([
    loadAll<FeeItemX>(viewPath, filter, signal),
    loadAll<{ feeItemId: number }>(path, filter, signal)
  ])
  const used = new Set(linked.map((row) => row.feeItemId))
  const result = new Map<number, Choice>()
  for (const row of rows) {
    if (
      row.servKindId !== servKindId ||
      row.servItemId !== servItemId ||
      used.has(row.feeItemId) ||
      !hasCostName(row)
    )
      continue
    result.set(row.feeItemId, {
      id: row.feeItemId,
      displayName: row.feeItemDisplayName,
      names: row.feeItemNames,
      feeUnitDisplayName: row.feeUnitDisplayName,
      feeUnitNames: row.feeUnitNames,
      isSale: row.isSale,
      isBuy: row.isBuy,
      isActived: !!row.feeItemIsActived
    })
  }
  return [...result.values()]
}

export function addCosts(
  input: Scope & { feeItemIds: number[]; payType: number; servStatusId: number | null }
) {
  return api<number[]>(path + '/batch', { method: 'POST', body: JSON.stringify(input) })
}
