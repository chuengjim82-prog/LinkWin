import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useState } from 'react'
import { departmentApi } from '@/api/Auth/Department'
import { departmentLabel } from '@/components/department'
import { fieldText } from './fieldText'

export function useDepartmentLabels<E>(rows: E[], getId: ((row: E) => number | null) | undefined) {
  const { ui, reference } = useLanguage()
  const [result, setResult] = useState<{ rows: E[]; labels: Map<number, string> }>()

  useEffect(() => {
    if (!getId) return
    let cancelled = false
    const labels = new Map<number, string>()
    const ids = [...new Set(rows.map(getId).filter((id): id is number => typeof id === 'number'))]

    // 只解析当前页的不同部门，限制并发；刷新时重新获取，避免缓存过期名称。
    async function load() {
      while (!cancelled && ids.length) {
        const id = ids.shift()
        if (id === undefined) break
        let label: string
        try {
          const department = await departmentApi.detail(id)
          label = department
            ? departmentLabel(department)
            : ui('Form.DepartmentState', { id, state: reference.text('AppsMenu.Missing') })
        } catch {
          // 统一请求封装提示错误，单个名称失败不能影响其他行或清空员工列表。
          label = ui('Form.DepartmentState', { id, state: reference.text('AppsMenu.NameFailed') })
        }
        if (cancelled) return
        labels.set(id, label)
        setResult({ rows, labels: new Map(labels) })
      }
    }
    const workers = Math.min(4, ids.length)
    for (let index = 0; index < workers; index++) void load()
    return () => {
      cancelled = true
    }
  }, [rows, getId, ui, reference])

  return (value: number | null | undefined) => {
    if (value == null) return ''
    const label = result?.rows === rows ? result.labels.get(Number(value)) : undefined
    return (
      label ??
      ui('Form.DepartmentState', {
        id: fieldText(value),
        state: reference.text('AppsMenu.Loading')
      })
    )
  }
}
