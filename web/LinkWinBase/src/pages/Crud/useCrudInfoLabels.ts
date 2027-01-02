import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useState } from 'react'
import { crudInfoApi } from '@/api/Auth/CrudInfo'
import { fieldText } from './fieldText'
import { validateTreeResult } from './tree'

export function useCrudInfoLabels<E>(
  rows: E[],
  getId: ((row: E) => number | null) | undefined,
  request: object
) {
  const { reference } = useLanguage()
  const unnamed = reference.text('AppsMenu.Unnamed')
  const [result, setResult] = useState<{
    request: object
    labels: Map<number, string>
    failed: boolean
  }>()

  const needed = !!getId && rows.some((row) => getId(row) != null)
  useEffect(() => {
    if (!needed) return
    let cancelled = false
    // 全量功能映射按列表查询复用，单行保存不清空其他行的功能名称。
    crudInfoApi
      .all()
      .then((data) => {
        if (cancelled) return
        // 不完整的全量响应不能把尚未返回的功能误报为已删除。
        validateTreeResult(data)
        const labels = new Map(
          data.items.map((info) => [Number(info.id), info.crudName || unnamed])
        )
        setResult({ request, labels, failed: false })
      })
      .catch(() => {
        // 请求封装提示错误，名称查询失败不能清空菜单或改变原有关联。
        if (!cancelled) setResult({ request, labels: new Map(), failed: true })
      })
    return () => {
      cancelled = true
    }
  }, [request, needed, unnamed])

  return (value: number | null | undefined, nameOnly = false) => {
    if (value == null) return ''
    const current = result?.request === request ? result : undefined
    const name = current?.labels.get(value)
    if (name != null) return nameOnly ? name : `${name}（${value}）`
    const stateText = !current
      ? reference.text('AppsMenu.Loading')
      : current.failed
        ? reference.text('AppsMenu.NameFailed')
        : reference.text('AppsMenu.Missing')
    const detail = nameOnly ? stateText : `${fieldText(value)}，${stateText}`
    return `${reference.text('AppsMenu.crudInfoId')}（${detail}）`
  }
}
