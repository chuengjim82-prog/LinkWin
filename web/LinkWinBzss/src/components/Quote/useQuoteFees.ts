import { getQuoteText } from '@/i18n/useQuoteText'
import { useEffect, useMemo, useState } from 'react'
import { loadQuoteFees, uniqueQuoteFees } from '@/api/Finis/FeeItemX'
import type { FeeItemX } from '@/types/Finis/FeeItemX'
import type { FeeItem } from '@/types/Finis/FeeItem'
import useFeeName from '@/components/useFeeName'
type FeeFilter = {
  productId: number
  kindId: number
  typeId: number
  purchase: boolean
  fees: FeeItem[]
}

export type FeeScope = FeeFilter & ReturnType<typeof useQuoteFees>

export function useQuoteDetails<T extends { feeItemId: number }>(
  items: T[],
  saved: { servNameId?: number | null; servKindId?: number; servTypeId?: number } | undefined,
  purchase: boolean,
  fees: FeeItem[]
) {
  const filter = {
    productId: saved?.servNameId ?? 0,
    kindId: saved?.servKindId ?? 0,
    typeId: saved?.servTypeId ?? 0,
    purchase,
    fees
  }
  const lookup = useQuoteFees(filter)
  const ordered = useMemo(() => {
    if (!lookup.ranked.length) return items
    // 四个页面都已取齐明细。按费用映射排序，保留重复明细和失配历史项的相对顺序。
    const rank = new Map(lookup.ranked.map((fee, i) => [fee.feeItemId, i]))
    const last = rank.size
    return [...items].sort(
      (a, b) => (rank.get(a.feeItemId) ?? last) - (rank.get(b.feeItemId) ?? last)
    )
  }, [items, lookup.ranked])
  return { scope: { ...filter, ...lookup }, ordered }
}
export type FeeChoice = {
  value: number
  label: string
  searchText: string
  unit: string
}
function useQuoteFees({ productId, kindId, typeId, purchase }: FeeFilter) {
  const key = [kindId, typeId, productId, purchase].join(':')
  const [result, setResult] = useState<{ key: string; rows?: FeeItemX[]; error?: string }>()
  const { rows, error = '' } = result?.key === key ? result : {}
  const [attempt, setAttempt] = useState(0)
  const { feeName, feeOption } = useFeeName()
  useEffect(() => {
    const ctrl = new AbortController()
    loadQuoteFees(kindId, typeId, productId, purchase, ctrl.signal)
      .then((items) => {
        if (!ctrl.signal.aborted) setResult({ key, rows: items })
      })
      .catch((e) => {
        if (!ctrl.signal.aborted)
          setResult({
            key,
            error: e instanceof Error ? e.message : getQuoteText('LoadFeesFailed')
          })
      })
    return () => ctrl.abort()
  }, [key, kindId, typeId, productId, purchase, attempt])
  const ranked = useMemo(() => uniqueQuoteFees(rows ?? [], typeId), [rows, typeId])
  const options = ranked.map((r) => {
    const fee = feeOption({
      id: r.feeItemId,
      displayName: r.feeItemDisplayName,
      names: r.feeItemNames
    })
    const unit = feeName({
      id: r.feeItemId,
      displayName: r.feeUnitDisplayName,
      names: r.feeUnitNames
    })
    return {
      ...fee,
      label: fee.label || '#' + r.feeItemId,
      unit
    }
  })

  return {
    rows,
    ranked,
    options,
    loading: !rows && !error,
    error,
    retry: () => {
      setResult(undefined)
      setAttempt((n) => n + 1)
    }
  }
}
