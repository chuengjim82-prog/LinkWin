import useQuoteText, { getQuoteText } from '@/i18n/useQuoteText'
import { useEffect, useState } from 'react'
import type { PurchaseTemplate } from '@/types/FinsCg/BjTplInfo'
import type { Field } from './fields'
import type { InfoTableProps } from './InfoTable'

type CheckItems = (id: number, signal: AbortSignal) => Promise<boolean>

// 主表没有明细数量，仅在编辑当行时读取一条，未确认前不开放业务类型。
function useKindLock(checkItems: CheckItems, id?: number) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ id: number; locked?: boolean; error?: string }>()
  if (result && result.id !== id) setResult(undefined)
  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    const { signal } = controller
    void checkItems(id, signal).then(
      (locked) => {
        if (!signal.aborted) setResult({ id, locked })
      },
      () => {
        if (!signal.aborted) setResult({ id, error: getQuoteText('CheckItemsFailed') })
      }
    )
    return () => controller.abort()
  }, [checkItems, id, attempt])
  return {
    result: result?.id === id ? result : undefined,
    retry: () => {
      setResult(undefined)
      setAttempt((n) => n + 1)
    }
  }
}

type ServiceRow = Pick<PurchaseTemplate, 'id' | 'servKindId' | 'servTypeId' | 'servNameId'>

export default function useServiceFields<T extends ServiceRow>(
  { editor, kinds, types, products }: InfoTableProps<T>,
  checkItems: CheckItems
) {
  const text = useQuoteText()
  const active = editor.draft?.row
  const lock = useKindLock(checkItems, active?.id)
  const kindOptions = kinds.rows.map((item) => ({ label: item.displayName, value: item.id }))
  const productField: Field<T> = {
    key: 'servNameId',
    title: text('Product'),
    kind: 'select',
    width: 158,
    display: (row) =>
      products.rows.find((p) => p.id === row.servNameId)?.displayName ||
      (row.servNameId ? String(row.servNameId) : text('Required')),
    options: products.rows
      .filter((p) => p.isActived && p.isBuy && p.servKindId === active?.servKindId)
      .map((p) => ({ value: p.id, label: p.displayName })),
    loading: products.props.loading,
    loadError: products.error,
    retry: products.retry
  }
  const fields: Field<T>[] = [
    {
      key: 'servKindId',
      title: text('Kind'),
      kind: 'select',
      width: 146,
      display: (row) =>
        kinds.rows.find((k) => k.id === row.servKindId)?.displayName ?? String(row.servKindId),
      options: lock.result?.locked === false ? kindOptions : [],
      loading: !lock.result || kinds.props.loading,
      locked: lock.result?.locked ? text('KindLocked') : undefined,
      loadError: lock.result?.error || kinds.error,
      retry: lock.result?.error ? lock.retry : kinds.retry,
      pick: (row, servKindId) => ({ ...row, servKindId, servTypeId: 0, servNameId: null }),
      requiredProduct: productField
    },
    {
      key: 'servTypeId',
      title: text('Type'),
      kind: 'select',
      width: 156,
      optional: true,
      display: (row) =>
        types.rows.find((t) => t.id === row.servTypeId)?.displayName ||
        (row.servTypeId ? String(row.servTypeId) : '—'),
      options: types.rows
        .filter((t) => t.isActived && t.servKindId === active?.servKindId)
        .map((t) => ({ value: t.id, label: t.displayName })),
      loading: types.props.loading,
      loadError: types.error,
      retry: types.retry
    },
    productField
  ]
  return { fields, lock, productField }
}
