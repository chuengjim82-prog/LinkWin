import { useListState } from '@shared/hooks/ListHistory'
import { useEffect, useMemo, useRef, useState, type Key } from 'react'
import type { Entity, ResourceDef } from '@/resources/types'
import { useApp } from '@/store/AppContext'
import {
  ancestors,
  buildTree,
  ISSUE_GROUP,
  treeView,
  validateTreeResult,
  type TreeModel
} from './tree'

export function useResourceQuery<E extends Entity, F extends object, C, U>(
  resource: ResourceDef<E, F, C, U>,
  size: number
) {
  const { isCurrentSession } = useApp()
  const [treeModel, setTreeModel] = useState<TreeModel<E>>()
  const [query, setQuery] = useListState<{ page: number; keyword: string; appsId: number | null }>(
    'crud:' + resource.path,
    {
      page: 1,
      keyword: '',
      appsId: null
    }
  )
  const [reloadVersion, setReloadVersion] = useState(0)
  const [expandedKeys, setExpandedKeys] = useState<Key[]>([])
  const [searchExpansion, setSearchExpansion] = useState<{
    source: object | undefined
    keys: Key[]
  }>()
  const [location, setLocation] = useState<{ id: number; scroll: boolean }>()
  const locatedId = location?.id ?? null
  const [selectedId, setSelectedId] = useState<number | typeof ISSUE_GROUP | null>(null)
  const initializedTree = useRef(false)
  const pendingLocateRef = useRef<number | null>(null)
  const [total, setTotal] = useState(0)
  const [items, setItems] = useState<E[]>([])
  const view = useMemo(
    () => (treeModel ? treeView(treeModel, query.keyword, query.appsId) : undefined),
    [treeModel, query.keyword, query.appsId]
  )
  // 单行合并会产生新视图，按查询条件保留用户手动调整的展开状态。
  const searchSource = resource.tree?.loadSaved ? query : view
  const searchExpandedKeys =
    searchExpansion && searchExpansion.source === searchSource
      ? searchExpansion.keys
      : resource.tree?.defaultCollapsed && !query.keyword.trim()
        ? expandedKeys
        : (view?.expandable ?? [])
  const setSearchExpandedKeys = (keys: Key[]) => setSearchExpansion({ source: searchSource, keys })
  const searching = Boolean(resource.tree && (query.keyword.trim() || query.appsId != null))
  const requestPage = resource.tree ? 1 : query.page
  const requestSize = resource.tree ? 0 : size
  const requestKeyword = resource.tree ? '' : query.keyword
  const request = useMemo(
    () => ({
      load: resource.load,
      page: requestPage,
      size: requestSize,
      keyword: requestKeyword,
      tree: resource.tree,
      version: reloadVersion
    }),
    [resource.load, requestPage, requestSize, requestKeyword, resource.tree, reloadVersion]
  )
  const [loadResult, setLoadResult] = useState<{ request: typeof request; failed: boolean }>()
  // 结果只属于发起它的查询；新查询立即进入加载态，无须在 Effect 中同步重置。
  const loading = loadResult?.request !== request
  const loadFailed = loadResult?.request === request && loadResult.failed
  const interactionBlocked = loading || loadFailed
  const viewportRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (viewportRef.current) viewportRef.current.scrollTop = 0
  }, [requestPage, requestSize, requestKeyword])
  useEffect(() => {
    let cancelled = false

    const pending = request.load(request.page, request.size, request.keyword)
    pending
      .then((result) => {
        if (cancelled || !isCurrentSession()) return
        if (request.tree) validateTreeResult(result)
        const lastPage = Math.max(1, Math.ceil(result.total / request.size))
        if (!request.tree && request.page > lastPage) {
          setQuery((current) => ({ ...current, page: lastPage }))
          return
        }
        setTotal(result.total)
        const rows = result.items
        setItems(rows)
        if (request.tree) {
          const model = buildTree(rows, request.tree)
          setTreeModel(model)
          const focusId = pendingLocateRef.current
          pendingLocateRef.current = null
          const path: Key[] = focusId === null ? [] : ancestors(model, focusId)
          if (focusId !== null && model.issues.get(focusId)) path.push(ISSUE_GROUP)
          const expandRoots = !initializedTree.current && !request.tree.defaultCollapsed
          initializedTree.current = true
          setExpandedKeys((current) => [
            ...new Set([
              ...(expandRoots
                ? treeView(model, '')
                    .roots.filter((row) => row.children?.length)
                    .map((row) => row.id)
                : current.filter((key) => key === ISSUE_GROUP || model.byId.has(Number(key)))),
              ...path
            ])
          ])
          if (focusId !== null) {
            setLocation({ id: focusId, scroll: true })
            setSelectedId(focusId)
          }
        }
        setLoadResult({ request, failed: false })
      })
      .catch(() => {
        // 网络错误由拦截器提示；全量结果校验失败同样显示失败状态，不能误报为暂无数据。
        if (!cancelled && isCurrentSession()) setLoadResult({ request, failed: true })
      })
    return () => {
      // 后发查询、重置或翻页会清理前次请求，旧结果不能覆盖当前筛选。
      cancelled = true
    }
  }, [request, viewportRef, isCurrentSession, setQuery])

  function mergeSavedRow(row: E) {
    if (!request.tree || !treeModel) return
    const existing = treeModel.byId.has(row.id)
    const rows = existing ? items.map((item) => (item.id === row.id ? row : item)) : [...items, row]
    // 上级、排序和名称可能同时变化，复用完整树的排序和层级校验。
    const model = buildTree(rows, request.tree)
    setItems(rows)
    setTotal(rows.length)
    setTreeModel(model)
    const path: Key[] = ancestors(model, row.id)
    if (model.issues.get(row.id)) path.push(ISSUE_GROUP)
    const expanded = searching ? searchExpandedKeys : expandedKeys
    const keys = [...new Set([...expanded, ...path])]
    if (searching) setSearchExpandedKeys(keys)
    else setExpandedKeys(keys)
    setSelectedId(row.id)
    setLocation({ id: row.id, scroll: !existing })
  }

  useEffect(() => {
    if (!location?.scroll || loading || !view?.visible.has(location.id)) return
    const frame = requestAnimationFrame(() => {
      const row = viewportRef.current?.querySelector<HTMLElement>(`[data-row-key="${location.id}"]`)
      row?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    })
    return () => cancelAnimationFrame(frame)
  }, [location, loading, view, viewportRef])
  return {
    query,
    setQuery,
    setReloadVersion,
    mergeSavedRow,
    expandedKeys,
    setExpandedKeys,
    locatedId,
    selectedId,
    setSelectedId,
    pendingLocateRef,
    total,
    items,
    treeModel,
    view,
    searchExpandedKeys,
    setSearchExpandedKeys,
    searching,
    request,
    loading,
    loadFailed,
    interactionBlocked,
    viewportRef
  }
}
