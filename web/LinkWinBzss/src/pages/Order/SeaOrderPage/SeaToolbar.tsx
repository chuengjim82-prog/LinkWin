import { seaText } from '@/i18n/seaText'
import { useFunctionAccess } from '@shared/useFunctionAccess'
import { useEffect, useRef, useState } from 'react'
import { Button, message } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import ColumnSettings from '@shared/components/ColumnSettings'
import { ApiError } from '@/api'
import { searchSeaOrders } from '@/api/Order/SeaOrder'
import type { Options, SeaSearch } from '@/types/Order/SeaOrder'
import type { Field, useSeaColumns } from './listColumns'
import { format } from './model'
import useSeaText from './useSeaText'
import styles from './SeaFilters.module.css'

type Props = {
  options: Options
  query: SeaSearch
  disabled: boolean
  columns: ReturnType<typeof useSeaColumns>
}

function csv(value: string) {
  return '"' + (/^\s*[=+@-]|^[\t\r\n]/.test(value) ? "'" : '') + value.replaceAll('"', '""') + '"'
}

export default function useSeaToolbar({ options, query, disabled, columns }: Props) {
  const can = useFunctionAccess()
  const { tr, ui, label, timeZone } = useSeaText()
  const navigate = useNavigate()
  const [exporting, setExporting] = useState(false)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])
  const { visible } = columns
  const byBox = query.scope === 'container'

  async function download() {
    if (disabled || request.current) return
    const controller = new AbortController()
    request.current = controller
    setExporting(true)
    try {
      const fields: Field[] = byBox ? visible : ['OrderId', ...visible]
      const lines = [fields.map((key) => csv(label(key))).join(',')]
      const size = 500
      const seen = new Set<number>()
      let expected: number | undefined
      const incomplete = tr(
        'ExportIncomplete',
        '导出期间数据发生变化或返回不完整，未生成文件。请重新查询后再导出。',
        'The results changed or were incomplete. No file was created. Search again before exporting.',
        'تغيرت النتائج أو لم تكتمل. لم يتم إنشاء الملف. أعد البحث ثم التصدير.'
      )
      for (let page = 1; ; page++) {
        const result = await searchSeaOrders({ ...query, page, size }, controller.signal)
        if (controller.signal.aborted) return
        // 搜索按偏移量分页。中途插入、删除或缺页时不能把残缺的 CSV 当成完整结果。
        expected ??= result.total
        if (
          !expected ||
          result.total !== expected ||
          result.items.length !== Math.min(size, expected - seen.size)
        )
          throw new Error(incomplete)
        for (const row of result.items) {
          if (seen.has(row.id)) throw new Error(incomplete)
          seen.add(row.id)
          lines.push(
            fields.map((key) => csv(format(row, key, options, undefined, timeZone))).join(',')
          )
        }
        if (seen.size === expected) break
      }
      const url = URL.createObjectURL(
        new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
      )
      const a = document.createElement('a')
      a.href = url
      a.download = byBox ? seaText('BoxCsv') : seaText('OrderCsv')
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 20000)
    } catch (e) {
      if (controller.signal.aborted) return
      if (e instanceof ApiError && e.status === 401) void navigate('/login', { replace: true })
      else message.error(e instanceof Error ? e.message : String(e))
    } finally {
      request.current = null
      if (!controller.signal.aborted) setExporting(false)
    }
  }

  return (
    <>
      <ColumnSettings
        key={byBox ? 'box' : 'order'}
        fields={columns.keys.map((key) => ({ key, title: label(key) }))}
        visible={visible}
        onChange={columns.change}
        labels={{
          trigger: tr('ColumnSettings', '列设置', 'Columns', 'الأعمدة'),
          title: tr('VisibleColumns', '显示列', 'Visible columns', 'الأعمدة الظاهرة'),
          all: tr('ShowAll', '显示全部', 'Show all', 'عرض الكل')
        }}
      />
      {can('export') && (
        <Button
          type="text"
          size="small"
          className={styles.download}
          aria-label={ui('Button.Export')}
          title={ui('Button.Export')}
          icon={<DownloadOutlined />}
          onClick={() => void download()}
          loading={exporting}
          disabled={disabled}
        />
      )}
    </>
  )
}
