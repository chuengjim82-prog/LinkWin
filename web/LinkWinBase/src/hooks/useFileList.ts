import { useListState } from '@shared/hooks/ListHistory'
import useLanguage from '@shared/i18n/useLanguage'
import { readPageSize, writePageSize } from '@shared/hooks/useListPreferences'
import { useState, useCallback } from 'react'
import { usePagedResult } from '@shared/hooks/usePagedResult'
import type { Page } from '@/types/File/File'

type Query = { page: number; size: number; keyword: string; bucketId?: number | undefined }

export function useFileList<T>(
  load: (query: Query, signal: AbortSignal) => Promise<Page<T>>,
  storageKey = 'file-list'
) {
  const { ui } = useLanguage()
  const [query, setQuery] = useListState<Query>('files:' + storageKey, () => ({
    page: 1,
    size: readPageSize(storageKey),
    keyword: ''
  }))
  const [selectedId, onSelect] = useState<number | null>(null)
  const [draft, setDraft] = useState(query.keyword)
  const pageChange = useCallback(
    (page: number) => setQuery((current) => ({ ...current, page })),
    [setQuery]
  )
  const { rows, total, loading, error, syncPage } = usePagedResult(query, load, pageChange)
  const filters = {
    value: draft,
    onChange: setDraft,
    loading,
    onSearch: (value: string) => setQuery({ ...query, page: 1, keyword: value.trim() }),
    onReset: () => setQuery({ page: 1, size: query.size, keyword: '' })
  }
  const list = {
    resourceKey: storageKey,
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
        if (size !== query.size) writePageSize(storageKey, size)
        setQuery({ ...query, page, size })
      }
    }
  }
  return {
    list,
    filters,
    refresh: () => syncPage(),
    bucketId: query.bucketId,
    filterBucket: (bucketId: number | undefined) =>
      setQuery({ ...query, page: 1, keyword: draft.trim(), bucketId })
  }
}
