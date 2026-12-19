import useLanguage from '@shared/i18n/useLanguage'
import { loadAll } from '@/api/loadAll'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Select, message } from 'antd'
import { ApiError } from '@/api'

const codeLimit = 50

type SupplierType = {
  id: number
  itemCode: string
  displayName: string
  names: Record<string, string>
}

async function loadSupplierTypeItems(signal: AbortSignal) {
  signal.throwIfAborted()
  const items = await loadAll<SupplierType>('/base/api/basc/options/SuppType', undefined, signal)
  if (new Set(items.map((item) => item.id)).size !== items.length)
    throw new Error('供应商类别已发生变化，请重新打开')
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
  const { langCode, defaultCode } = useLanguage()
  const navigate = useNavigate()
  const [reload, setReload] = useState(0)
  const [items, setItems] = useState<SupplierType[]>([])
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
    const name =
      item.names[langCode] || item.names[defaultCode] || item.names.zh || item.displayName
    return {
      value: code,
      label: name || code,
      search: [code, ...Object.values(item.names)].filter(Boolean).join(' ')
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
