import useLanguage from '@shared/i18n/useLanguage'
import { readPageSize, writePageSize } from '@shared/hooks/useListPreferences'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '@/api'
import { searchSeaOrders } from '@/api/Order/SeaOrder'
import type { Options, SeaCounts, SeaFilters, SeaSearch } from '@/types/Order/SeaOrder'
import { parentStatus, statusTabs } from './model'

type Snapshot = {
  query: SeaSearch
  langCode: string
  revision: number
  attempt: number
  data?: Awaited<ReturnType<typeof searchSeaOrders>>
  error?: string
}

const filterKeys: (keyof SeaFilters)[] = [
  'numbers',
  'containerNumbers',
  'customerId',
  'customsPortId',
  'servTypeId',
  'servNameId',
  'start',
  'end'
]

// 一级数量只依赖普通筛选，二级还依赖选中的管理状态。翻页和切换同级待办可以复用。
function matchingCounts(
  snapshot: Snapshot | undefined,
  query: SeaSearch
): Partial<SeaCounts> | undefined {
  if (!snapshot?.data || filterKeys.some((key) => snapshot.query[key] !== query[key])) return
  if (snapshot.query.status !== query.status) return { primary: snapshot.data.primary }
  return snapshot.data
}

export default function useSeaList(revision: number, options: Options) {
  const { langCode } = useLanguage()
  const navigate = useNavigate()
  const login = useEffectEvent(() => void navigate('/login', { replace: true }))
  const viewport = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState<SeaSearch>(() => ({
    scope: 'all',
    page: 1,
    size: readPageSize('sea-orders')
  }))
  const persistedSize = useRef(query.size)
  useEffect(() => {
    if (persistedSize.current === query.size) return
    persistedSize.current = query.size
    writePageSize('sea-orders', query.size)
  }, [query.size])
  const [snapshot, setSnapshot] = useState<Snapshot>()
  const [attempt, setAttempt] = useState(0)
  const tabs = statusTabs(options, query)

  // 切语言、重新加载配置或从新增抽屉更新选项，都可能让已选状态失效。
  // 发起查询前修正选择，避免按钮已经隐藏，后台仍按旧 code 筛选。
  const primaryValid =
    query.status == null || tabs.some((s) => s.StatusLevel === 1 && s.Statusi === query.status)
  const taskValid =
    query.scope === 'all' ||
    tabs.some(
      (s) =>
        s.StatusLevel === 2 &&
        s.Statusi === query.code &&
        s.ObjectType === (query.scope === 'container' ? 2 : 1) &&
        (query.status == null || parentStatus(s) === query.status)
    )
  if (!primaryValid || !taskValid) {
    setQuery({
      ...query,
      status: primaryValid ? query.status : undefined,
      scope: 'all',
      code: undefined,
      page: 1
    })
  }

  // 保存后仅重新核对当前页和三组计数。手动查询及翻页才移动列表位置。
  const current = snapshot?.query === query && snapshot.langCode === langCode
  const syncing = current && (snapshot.revision !== revision || snapshot.attempt !== attempt)
  const reconcile = useEffectEvent(() => current && !!snapshot.data)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const background = reconcile()
    searchSeaOrders(query, signal)
      .then((data) => {
        if (signal.aborted) return
        const last = Math.max(1, Math.ceil(data.total / query.size))
        if (query.page > last) {
          setQuery({ ...query, page: last })
          return
        }
        setSnapshot({ query, langCode, revision, attempt, data })
        if (!background) {
          viewport.current?.scrollTo(0, 0)
          viewport.current?.querySelector('.ant-table-body, .ant-table-content')?.scrollTo(0, 0)
        }
      })
      .catch((reason: unknown) => {
        if (signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401) {
          login()
          return
        }
        const error = reason instanceof Error ? reason.message : String(reason)
        setSnapshot((last) => ({
          query,
          langCode,
          revision,
          attempt,
          error,
          data: background ? last?.data : undefined
        }))
      })
    return () => controller.abort()
  }, [query, langCode, revision, attempt])

  return {
    query,
    setQuery,
    tabs,
    viewport,
    retry: () => setAttempt((n) => n + 1),
    loading: !current || (syncing && !snapshot.data),
    syncing,
    error: current && !syncing ? snapshot.error : undefined,
    data: current ? snapshot.data : undefined,
    counts: matchingCounts(snapshot, query)
  }
}
