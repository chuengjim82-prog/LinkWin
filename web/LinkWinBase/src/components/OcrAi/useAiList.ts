import { useCallback, useState } from 'react'
import { useListState } from '@shared/hooks/ListHistory'
import { readPageSize, writePageSize } from '@shared/hooks/useListPreferences'
import { usePagedResult } from '@shared/hooks/usePagedResult'
import type { Page, Query } from '@/types/OcrAi/Common'
import { useAiText } from './useAiText'

export function useAiList<T>(
  key: string,
  load: (q: Query, signal: AbortSignal) => Promise<Page<T>>,
  defaultMonth?: () => string
) {
  const { ui } = useAiText()
  const [query, setQuery] = useListState<Query>(key, () => ({
    page: 1,
    size: readPageSize(key),
    keyword: '',
    ...(defaultMonth ? { month: defaultMonth() } : {})
  }))
  const [draft, setDraft] = useState(query.keyword)
  const [selectedId, onSelect] = useState<number | null>(null)
  const setPage = useCallback((page: number) => setQuery((q) => ({ ...q, page })), [setQuery])
  const { rows, total, error, loading, syncPage } = usePagedResult(query, load, setPage)
  const change = (patch: Partial<Query>) =>
    setQuery((q) => ({ ...q, page: 1, keyword: draft.trim(), ...patch }))
  return {
    query,
    change,
    refresh: () => syncPage(),
    filters: {
      value: draft,
      onChange: setDraft,
      loading,
      onSearch: (value: string) => change({ keyword: value.trim() }),
      onReset: () => {
        setDraft('')
        setQuery({
          page: 1,
          size: query.size,
          keyword: '',
          ...(defaultMonth ? { month: defaultMonth() } : {})
        })
      }
    },
    list: {
      resourceKey: key,
      dataSource: rows,
      selectedId,
      onSelect,
      loading,
      error: error ? ui('Message.LoadRetry') : undefined,
      retry: () => syncPage(),
      page: {
        current: query.page,
        size: query.size,
        total,
        onChange: (page: number, size: number) => {
          writePageSize(key, size)
          setQuery((q) => ({ ...q, page, size }))
        }
      }
    }
  }
}
