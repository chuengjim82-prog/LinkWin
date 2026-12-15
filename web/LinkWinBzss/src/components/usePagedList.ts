import { useCallback, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePagedResult } from '@shared/hooks/usePagedResult'
import { api, ApiError } from '@/api'
export function usePagedList<T>(path: string) {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [keyword, setKeyword] = useState('')
  const [version, setVersion] = useState(0)
  const refresh = useCallback(() => setVersion((v) => v + 1), [])
  const request = useMemo(
    () => ({ path, page, size: pageSize, keyword, version }),
    [path, page, pageSize, keyword, version]
  )
  const fetchPage = useCallback(
    async (q: typeof request, signal: AbortSignal) => {
      const params = new URLSearchParams({ page: String(q.page), size: String(q.size) })
      if (q.keyword.trim()) params.set('keyword', q.keyword.trim())
      try {
        return await api<{ items: T[]; total: number }>(q.path + '?' + params, { signal })
      } catch (error) {
        if (!signal.aborted && error instanceof ApiError && error.status === 401)
          navigate('/login', { replace: true })
        throw error
      }
    },
    [navigate]
  )
  const result = usePagedResult(request, fetchPage, setPage)
  return { ...result, page, setPage, pageSize, setPageSize, setKeyword, refresh }
}
