import { useEffect, useState } from 'react'
type Page<T> = { items: T[]; total: number }
// 查询条件不变时，request 和 load 必须保持引用稳定。
export function usePagedResult<Q extends { page: number; size: number }, T>(
  request: Q,
  load: (query: Q, signal: AbortSignal) => Promise<Page<T>>,
  setPage: (n: number) => void
) {
  const [result, setResult] = useState<{ request: Q; data?: Page<T>; error?: string }>()
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    void load(request, signal)
      .then((data) => {
        if (signal.aborted) return
        if (!Array.isArray(data?.items) || !Number.isSafeInteger(data.total) || data.total < 0)
          throw new Error('分页数据格式不正确')
        const last = Math.max(1, Math.ceil(data.total / request.size))
        if (request.page > last) {
          setPage(last)
          return
        }
        setResult({ request, data })
      })
      .catch((reason: unknown) => {
        if (!signal.aborted)
          setResult({ request, error: (reason instanceof Error && reason.message) || '加载失败' })
      })
    return () => controller.abort()
  }, [request, load, setPage])
  const current = result?.request === request ? result : undefined
  return {
    rows: current?.data?.items ?? [],
    total: current?.data?.total ?? 0,
    loading: !current,
    error: current?.error
  }
}
