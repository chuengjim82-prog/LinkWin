import { useEffect, useState } from 'react'
import { Select, message } from 'antd'
import { loadSupplierTypeItems, type SupplierTypeItem } from '@/api/supplierTypes'

export default function SuppTypeSelect({
  value,
  onChange,
  disabled
}: {
  value?: string | null
  onChange?: (value: string) => void
  disabled?: boolean
}) {
  const [reload, setReload] = useState(0)
  const [loaded, setLoaded] = useState<{
    token: number
    failed: boolean
    items: SupplierTypeItem[]
  }>()
  const loading = loaded?.token !== reload
  const items = loaded?.token === reload && !loaded.failed ? loaded.items : []

  useEffect(() => {
    let cancelled = false
    const token = reload
    loadSupplierTypeItems()
      .then((rows) => {
        if (!cancelled) setLoaded({ token, failed: false, items: rows })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setLoaded({ token, failed: true, items: [] })
        if (error instanceof Error && error.message.startsWith('供应商类别')) {
          message.error(error.message)
        }
      })
    return () => {
      cancelled = true
    }
  }, [reload])

  const current = typeof value === 'string' ? value.trim() : ''
  const options = items.map((item) => {
    const code = item.itemCode.trim()
    const name = item.itemName.trim()
    return { value: code, label: name || code, search: `${name} ${code}` }
  })
  if (current && !options.some((option) => option.value === current)) {
    options.push({ value: current, label: current, search: current })
  }

  return (
    <Select<string | null>
      allowClear
      disabled={disabled ?? false}
      loading={loading}
      value={current || null}
      options={options}
      showSearch={{
        filterOption: (input, option) =>
          String(option?.search ?? '')
            .toLowerCase()
            .includes(input.trim().toLowerCase())
      }}
      placeholder="请选择供应商类别"
      notFoundContent={
        loaded?.failed ? (
          <button type="button" onClick={() => setReload((count) => count + 1)}>
            重新加载
          </button>
        ) : (
          '未找到匹配的供应商类别'
        )
      }
      onChange={(next) => onChange?.(typeof next === 'string' ? next : '')}
    />
  )
}
