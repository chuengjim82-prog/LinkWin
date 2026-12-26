import { useCallback, useEffect, useState } from 'react'
type Page<T> = { items: T[]; total: number }
// 查询条件不变时，request 和 load 必须保持引用稳定。
export function usePagedResult<Q extends { page: number; size: number }, T>(
  request: Q,
  load: (query: Q, signal: AbortSignal) => Promise<Page<T>>,
  setPage: (n: number) => void
) {
  const [result, setResult] = useState<{
    request: Q
    revision: number
    data?: Page<T>
    error?: string
  }>()
  const [revision, setRevision] = useState(0)
  // 同一查询保存后可直接替换分页数据，或保留原结果直到后台请求结束。
  const syncPage = useCallback(
    (data?: Page<T>) => {
      if (data)
        setResult((current) =>
          current?.request === request ? { request, data, revision } : current
        )
      else setRevision((value) => value + 1)
    },
    [request, revision]
  )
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
        setResult({ request, data, revision })
      })
      .catch((reason: unknown) => {
        if (!signal.aborted)
          setResult({
            request,
            revision,
            error: (reason instanceof Error && reason.message) || '加载失败'
          })
      })
    return () => controller.abort()
  }, [request, load, setPage, revision])
  const current = result?.request === request ? result : undefined
  return {
    syncPage,
    syncing: !!current && current.revision !== revision,
    rows: current?.data?.items ?? [],
    total: current?.data?.total ?? 0,
    loading: !current || (!!current.error && current.revision !== revision),
    error: current?.revision === revision ? current.error : undefined
  }
}
