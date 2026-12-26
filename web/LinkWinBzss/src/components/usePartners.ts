import useQuoteText from '@/i18n/useQuoteText'
import { useEffectEvent, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { message } from 'antd'
import { api, ApiError } from '@/api'
import { optionsCache } from '@/api/optionCache'

type Partner = { id: number; code: string; nameCn: string }
type Kind = 'customer' | 'supplier'
type Page = { items: Partner[]; total: number }
function pageOf(kind: Kind, params: URLSearchParams) {
  const path = '/bzss/api/base/' + kind + '?' + params
  return optionsCache.get(path, 2, async (signal) => {
    const page = await api<Page>(path, { signal })
    // 在写入缓存之前校验，失败后才能用同一关键词重新请求。
    if (
      !Array.isArray(page?.items) ||
      !Number.isSafeInteger(page.total) ||
      page.total < page.items.length ||
      page.items.some(
        (item) =>
          !Number.isSafeInteger(item?.id) ||
          item.id <= 0 ||
          typeof item.code !== 'string' ||
          typeof item.nameCn !== 'string'
      )
    )
      throw new Error('客户或供应商数据异常，请重新加载')
    return page
  })
}

// 只查询当前页引用的名称。分批控制 URL 长度，编辑页也可回显不在首屏的选项。
export function usePartners(kind: Kind, ids: number[]) {
  const navigate = useNavigate()
  const login = useEffectEvent(() => navigate('/login', { replace: true }))
  const key = [...new Set(ids.filter((id) => Number.isSafeInteger(id) && id > 0))]
    .sort((a, b) => a - b)
    .join(',')
  const [result, setResult] = useState<{ key: string; items: Partner[] }>()
  useEffect(() => {
    if (!key) return
    let cancelled = false
    const values = key.split(',')
    const batches: Promise<Page>[] = []
    while (values.length) {
      const params = new URLSearchParams({ page: '1', size: '40' })
      for (const id of values.splice(0, 40)) params.append('ids', id)
      batches.push(pageOf(kind, params))
    }
    void Promise.all(batches)
      .then((pages) => {
        if (!cancelled) setResult({ key, items: pages.flatMap((p) => p.items) })
      })
      .catch((error) => {
        if (cancelled) return
        if (error instanceof ApiError && error.status === 401) login()
        else message.error('客户或供应商名称加载失败')
      })
    return () => {
      cancelled = true
    }
  }, [kind, key])
  return result?.key === key ? result.items : []
}

export function usePartnerSearch(kind: Kind, value?: number) {
  const navigate = useNavigate()
  const login = useEffectEvent(() => navigate('/login', { replace: true }))
  const selected = usePartners(kind, value ? [value] : [])
  const [query, setQuery] = useState({ keyword: '', page: 1 })
  const [result, setResult] = useState<{
    query: typeof query
    items: Partner[]
    total: number
    failed?: boolean
  }>()
  const loading = result?.query !== query
  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(
      () => {
        const params = new URLSearchParams({
          page: String(query.page),
          size: '30',
          keyword: query.keyword.trim()
        })
        void pageOf(kind, params)
          .then((page) => {
            if (cancelled) return
            setResult((prev) => ({
              query,
              total: page.total,
              items: query.page === 1 ? page.items : [...(prev?.items ?? []), ...page.items]
            }))
          })
          .catch((error) => {
            if (cancelled) return
            if (error instanceof ApiError && error.status === 401) login()
            else setResult({ query, items: [], total: 0, failed: true })
          })
      },
      query.keyword && query.page === 1 ? 250 : 0
    )
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [kind, query])
  const rows = result?.query.keyword === query.keyword ? result.items : []
  const items = new Map([...selected, ...rows].map((row) => [row.id, row]))
  const text = useQuoteText()
  const label = text(kind === 'supplier' ? 'Supplier' : 'Customer')
  return {
    items,
    failed: !loading && !!result?.failed,
    retry: () => setQuery({ keyword: query.keyword, page: 1 }),
    props: {
      loading,
      'aria-label': label,
      placeholder: result?.failed ? text('Reopen') : label,
      showSearch: {
        filterOption: false as const,
        onSearch: (keyword: string) => setQuery({ keyword, page: 1 })
      },
      onOpenChange: (open: boolean) => {
        if (open && (result?.failed || query.keyword)) setQuery({ keyword: '', page: 1 })
      },
      onPopupScroll: (event: React.UIEvent<HTMLDivElement>) => {
        const box = event.currentTarget
        if (
          !loading &&
          result &&
          rows.length < result.total &&
          box.scrollTop + box.clientHeight >= box.scrollHeight - 20
        )
          setQuery({ ...query, page: query.page + 1 })
      },
      options: rows.map((row) => ({ value: row.id, label: row.code + '-' + row.nameCn })),
      labelRender: ({
        value,
        label: current
      }: {
        value?: string | number
        label?: React.ReactNode
      }) => {
        const row = items.get(Number(value))
        return row ? row.code + '-' + row.nameCn : (current ?? value)
      }
    }
  }
}
