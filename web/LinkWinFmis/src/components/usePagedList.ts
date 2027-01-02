import { loadResourcePage } from '@/api/Common/Resource'
import { useListState } from '@shared/hooks/ListHistory'
import { useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePageSize } from '@shared/hooks/useListPreferences'
import { usePagedResult } from '@shared/hooks/usePagedResult'
import { ApiError } from '@/api'
export function usePagedList<T extends { id: number }>(
  path: string,
  filters: string | null = '',
  historyKey = path
) {
  const navigate = useNavigate()
  const [page, setPage] = useListState('page:' + historyKey, 1)
  const [pageSize, setPageSize] = usePageSize(path)
  const [keyword, setKeyword] = useListState('keyword:' + historyKey, '')
  const request = useMemo(
    () => ({ path, page, size: pageSize, keyword, filters }),
    [path, page, pageSize, keyword, filters]
  )
  const fetchPage = useCallback(
    async (q: typeof request, signal: AbortSignal) => {
      if (q.filters === null) return { items: [], total: 0 }
      const params = new URLSearchParams(q.filters)
      params.set('page', String(q.page))
      params.set('size', String(q.size))
      if (q.keyword.trim()) params.set('keyword', q.keyword.trim())
      try {
        return await loadResourcePage<T>(q.path, params, signal)
      } catch (error) {
        if (!signal.aborted && error instanceof ApiError && error.status === 401)
          void navigate('/login', { replace: true })
        throw error
      }
    },
    [navigate]
  )
  const result = usePagedResult(request, fetchPage, setPage)
  const { syncPage } = result
  const refresh = useCallback(() => syncPage(), [syncPage])

  function search(value: string) {
    const next = value.trim()
    // 页码和关键词不变时，也要重新请求当前列表。
    if (page === 1 && keyword === next) return refresh()
    setPage(1)
    setKeyword(next)
  }

  // 默认列表按创建时间倒序。筛选、关联字段和无法判断的分页边界交给服务端。
  function saveRow(row: T, creating: boolean) {
    const { rows, total } = result
    if (filters || keyword.trim() || !Number.isSafeInteger(row.id) || row.id <= 0) return syncPage()
    const exists = rows.some((item) => item.id === row.id)
    if (creating) {
      if (page !== 1 || exists) return syncPage()
      syncPage({ items: [row, ...rows].slice(0, pageSize), total: total + 1 })
    } else if (exists) {
      syncPage({ items: rows.map((item) => (item.id === row.id ? row : item)), total })
    } else syncPage()
  }
  return { ...result, saveRow, keyword, page, setPage, pageSize, setPageSize, search, refresh }
}
