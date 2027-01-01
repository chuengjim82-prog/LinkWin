import useLanguage from '../i18n/useLanguage'
import { readPageSize, writePageSize } from '../hooks/useListPreferences'
import { useEffect, useState } from 'react'
import type { OptionApi } from './types'
import type { Query, Row } from './types'

type PageState = { items: Row[]; total: number } & {
  query: Query
  kindId: number | undefined
  error: boolean
}

// undefined 表示类别列表，0 表示尚未选中类别。
function usePage(loadRows: OptionApi['loadRows'], kindId?: number) {
  const { ui } = useLanguage()
  const storageKey = kindId === undefined ? 'options-kinds' : 'options-items'
  const makeInitial = (): Query => ({ page: 1, size: readPageSize(storageKey), keyword: '' })
  const [request, setRequest] = useState(() => ({ kindId, query: makeInitial() }))
  if (request.kindId !== kindId) setRequest({ kindId, query: makeInitial() })
  const query = request.query
  function setQuery(next: Query) {
    if (next.size !== query.size) writePageSize(storageKey, next.size)
    setRequest({ kindId, query: next })
  }
  const [page, setPage] = useState<PageState>()
  const loading = page?.kindId !== kindId || page?.query !== query
  useEffect(() => {
    if (kindId === 0) return
    let active = true
    loadRows(query, kindId)
      .then(({ items, total }) => {
        if (!active) return
        const last = Math.max(1, Math.ceil(total / query.size))
        if (query.page > last) setRequest({ kindId, query: { ...query, page: last } })
        else setPage({ items, total, query, kindId, error: false })
      })
      .catch(() => {
        if (active) setPage({ items: [], total: 0, query, kindId, error: true })
      })
    return () => {
      active = false
    }
  }, [query, kindId, loadRows])

  function retry() {
    setQuery({ ...query })
  }

  // 仅在能确定排序和筛选结果时本地更新，否则只同步受影响的页。
  function apply(id: number, row?: Row) {
    setPage((prev) => {
      if (!prev || prev.kindId !== kindId || prev.query !== query) return prev
      const items = prev.items.filter((r) => r.id !== id)
      if (row) items.push(row)
      items.sort((a, b) => a.sortIndex - b.sortIndex || a.id - b.id)
      return { ...prev, items, total: prev.total + items.length - prev.items.length }
    })
  }
  function update(id: number, next?: Row) {
    if (!page || loading || page.error || query.keyword || !id) return retry()
    const before = page.items.find((r) => r.id === id)
    const belongs =
      next &&
      ('kindId' in next
        ? next.kindId === kindId
        : query.appsId === undefined || query.appsId === next.appsId)
    if (page.total > query.size && (!before || !belongs || before.sortIndex !== next?.sortIndex))
      return retry()
    if (!before && belongs && page.total >= query.size) return retry()
    apply(id, belongs ? next : undefined)
  }
  return {
    query,
    setQuery,
    loading,
    retry,
    update,
    rows: page?.kindId === kindId ? (page?.items ?? []) : [],
    total: page?.kindId === kindId ? (page?.total ?? 0) : 0,
    error: !loading && page?.error ? ui('Message.LoadFailed') : ''
  }
}

export function useOptions(loadRows: OptionApi['loadRows']) {
  const [selected, select] = useState(0)
  const kinds = usePage(loadRows)
  const current = kinds.rows.find((row) => row.id === selected) ?? kinds.rows[0]
  const items = usePage(loadRows, current?.id ?? 0)
  function choose(id: number) {
    select(id)
  }
  function changeKinds(query: Query) {
    kinds.setQuery(query)
  }
  return { kinds, items, current, choose, changeKinds }
}
