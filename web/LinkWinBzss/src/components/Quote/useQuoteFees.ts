import { getQuoteText } from '@/i18n/useQuoteText'
import { useEffect, useState } from 'react'
import { loadQuoteFees, uniqueQuoteFees } from '@/api/Finis/FeeItemX'
import type { FeeItemX } from '@/types/Finis/FeeItemX'
import type { FeeItem } from '@/types/Finis/FeeItem'
import useFeeName from '@/components/useFeeName'
export type FeeScope = {
  productId: number
  kindId: number
  typeId: number
  purchase: boolean
  fees: FeeItem[]
}

export function quoteFeeScope(
  saved: { servNameId?: number | null; servKindId?: number; servTypeId?: number } | undefined,
  purchase: boolean,
  fees: FeeItem[]
): FeeScope {
  return {
    productId: saved?.servNameId ?? 0,
    kindId: saved?.servKindId ?? 0,
    typeId: saved?.servTypeId ?? 0,
    purchase,
    fees
  }
}
export type FeeChoice = {
  value: number
  label: string
  searchText: string
  unit: string
}
export default function useQuoteFees({ productId, kindId, typeId, purchase }: FeeScope) {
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
  const options = uniqueQuoteFees(rows ?? [], typeId).map((r) => {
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
    options,
    loading: !rows && !error,
    error,
    retry: () => {
      setResult(undefined)
      setAttempt((n) => n + 1)
    }
  }
}
