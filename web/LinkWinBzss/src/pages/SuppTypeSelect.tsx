import { optionsCache } from '@/api/optionCache'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Select, message } from 'antd'
import { ApiError, api } from '@/api'

const codeLimit = 50

type OptionItem = { id: number; itemCode: string; nameCn: string; nameEn?: string; nameAr?: string }
type OptionType = { id: number; kindCode: string; names: Record<string, string> }
type Page<T> = { total: number; items: T[] }

function isPage(value: unknown): value is Page<unknown> {
  return (
    !!value &&
    typeof value === 'object' &&
    'total' in value &&
    typeof value.total === 'number' &&
    Number.isSafeInteger(value.total) &&
    value.total >= 0 &&
    'items' in value &&
    Array.isArray(value.items)
  )
}

function loadAll<T extends { id: number }>(path: string, signal: AbortSignal) {
  signal.throwIfAborted()
  return optionsCache.get('/bzss/api' + path, 10, (sharedSignal) => fetchAll<T>(path, sharedSignal))
}
async function fetchAll<T extends { id: number }>(path: string, signal: AbortSignal) {
  const rows: T[] = []
  for (let page = 1; ; page++) {
    const separator = path.includes('?') ? '&' : '?'
    const data = await api<Page<T>>(`/bzss/api${path}${separator}page=${page}&size=200`, { signal })
    if (!isPage(data)) throw new Error('供应商类别列表格式不正确')
    rows.push(...data.items)
    if (rows.length >= data.total) {
      if (rows.length !== data.total || new Set(rows.map((item) => item.id)).size !== rows.length) {
        throw new Error('供应商类别已发生变化，请重新打开')
      }
      return rows
    }
    if (!data.items.length) throw new Error('供应商类别列表不完整')
  }
}

async function loadSupplierTypeItems(signal: AbortSignal) {
  const types = await loadAll<OptionType>('/basc/option-kinds', signal)
  const type =
    types.find((item) => item.kindCode === 'SuppType') ??
    types.find((item) => item.names?.zh === '供应商类别')
  if (!type) return []
  const items = await loadAll<OptionItem>(`/basc/option-items?kindId=${type.id}`, signal)
  const codes = new Set<string>()
  return items.filter((item) => {
    const code = item.itemCode?.trim()
    if (!code || code.length > codeLimit || codes.has(code)) return false
    codes.add(code)
    return true
  })
}

export default function SuppTypeSelect({
  filter = false,
  value,
  onChange
}: {
  filter?: boolean
  value?: string | number | boolean | null
  onChange?: (value: string | undefined) => void
}) {
  const navigate = useNavigate()
  const [reload, setReload] = useState(0)
  const [items, setItems] = useState<OptionItem[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setFailed(false)
    loadSupplierTypeItems(controller.signal)
      .then((rows) => {
        if (controller.signal.aborted) return
        setItems(rows)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setFailed(true)
        if (error instanceof ApiError && error.status === 401) navigate('/login', { replace: true })
        else message.error(error instanceof Error ? error.message : '供应商类别加载失败')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [reload, navigate])

  const current = typeof value === 'string' ? value.trim() : ''
  const options = items.map((item) => {
    const code = item.itemCode.trim()
    const name = item.nameCn.trim()
    return {
      value: code,
      label: name || code,
      search: [name, code, item.nameEn, item.nameAr].filter(Boolean).join(' ')
    }
  })
  if (current && !options.some((option) => option.value === current)) {
    options.push({ value: current, label: current, search: current })
  }

  return (
    <Select
      aria-label={filter ? '供应商类别' : undefined}
      allowClear
      loading={loading}
      value={current || undefined}
      options={options}
      showSearch={{
        filterOption: (input, option) =>
          String(option?.search ?? '')
            .toLowerCase()
            .includes(input.trim().toLowerCase())
      }}
      placeholder={filter ? '供应商类别' : '请选择供应商类别'}
      notFoundContent={
        failed ? (
          <button type="button" onClick={() => setReload((count) => count + 1)}>
            重新加载
          </button>
        ) : (
          '未找到匹配的供应商类别'
        )
      }
      onChange={(next) => onChange?.(typeof next === 'string' ? next : undefined)}
    />
  )
}
