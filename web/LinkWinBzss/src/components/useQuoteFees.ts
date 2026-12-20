import { useEffect, useState } from 'react'
import { loadQuoteFees, uniqueQuoteFees } from '@/api/feeItemX'
import type { FeeItemX } from '@/types/feeItemX'
import useFeeName, { type FeeItem } from './useFeeName'
export type FeeScope = { kindId: number; typeId: number; purchase: boolean; fees: FeeItem[] }
export type FeeChoice = {
  value: number
  label: string
  searchText: string
  unit: string
}
export default function useQuoteFees({ kindId, typeId, purchase }: FeeScope) {
  const [rows, setRows] = useState<FeeItemX[]>()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const { feeName, feeOption } = useFeeName()
  useEffect(() => {
    const ctrl = new AbortController()
    loadQuoteFees(kindId, typeId, purchase, ctrl.signal)
      .then((items) => {
        if (!ctrl.signal.aborted) setRows(items)
      })
      .catch((e) => {
        if (!ctrl.signal.aborted) setError(e instanceof Error ? e.message : '加载费用项目失败')
      })
    return () => ctrl.abort()
  }, [kindId, typeId, purchase, attempt])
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
      setError('')
      setAttempt((n) => n + 1)
    }
  }
}
