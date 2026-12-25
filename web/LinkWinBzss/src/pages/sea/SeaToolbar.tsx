import { useFunctionAccess } from '@shared/useFunctionAccess'
import { useEffect, useRef, useState } from 'react'
import { Button, Checkbox, Modal, Popover, message } from 'antd'
import { DownloadOutlined, PlusOutlined, SettingOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import useMediaQuery from '@shared/components/useMediaQuery'
import { ApiError } from '@/api'
import { searchSeaOrders } from '@/api/seaOrder'
import type { Options, SeaSearch } from '@/types/seaOrder'
import type { Field, useSeaColumns } from './listColumns'
import { format } from './model'
import useSeaText from './useSeaText'
import styles from './SeaFilters.module.css'

type Props = {
  options: Options
  query: SeaSearch
  total?: number
  disabled: boolean
  columns: ReturnType<typeof useSeaColumns>
  onCreate: () => void
}

function ColumnSettings({ columns }: Pick<Props, 'columns'>) {
  const { tr, label, ui } = useSeaText()
  const { keys, visible, change } = columns
  const mobile = useMediaQuery('(max-width: 767px)')
  const [open, setOpen] = useState(false)
  const settings = tr('ColumnSettings', '列设置', 'Columns', 'الأعمدة')
  const trigger = (
    <Button
      type="text"
      aria-label={settings}
      title={settings}
      icon={<SettingOutlined />}
      onClick={mobile ? () => setOpen(true) : undefined}
    >
      <span className={styles.toolCaption}>{settings}</span>
    </Button>
  )
  const title = tr('VisibleColumns', '显示列', 'Visible columns', 'الأعمدة الظاهرة')
  const showAll = (
    <Button
      type="link"
      size="small"
      disabled={visible.length === keys.length}
      onClick={() => change(keys)}
    >
      {tr('ShowAll', '显示全部', 'Show all', 'عرض الكل')}
    </Button>
  )
  const content = (
    <Checkbox.Group<Field>
      className={styles.columns}
      options={keys.map((value) => ({
        value,
        label: label(value),
        disabled: visible.length === 1 && visible.includes(value)
      }))}
      value={visible}
      onChange={change}
    />
  )
  if (mobile)
    return (
      <>
        {trigger}
        <Modal
          open={open}
          title={title}
          onCancel={() => setOpen(false)}
          footer={
            <div className={styles.columnTitle}>
              {showAll}
              <Button type="primary" onClick={() => setOpen(false)}>
                {ui('Button.Close')}
              </Button>
            </div>
          }
        >
          {content}
        </Modal>
      </>
    )
  return (
    <Popover
      trigger="click"
      placement="bottom"
      title={
        <div className={styles.columnTitle}>
          {title}
          {showAll}
        </div>
      }
      content={content}
    >
      {trigger}
    </Popover>
  )
}

function csv(value: string) {
  return '"' + (/^\s*[=+@-]|^[\t\r\n]/.test(value) ? "'" : '') + value.replaceAll('"', '""') + '"'
}

export default function SeaToolbar({ options, query, total, disabled, columns, onCreate }: Props) {
  const can = useFunctionAccess()
  const { tr, ui, label, t } = useSeaText()
  const navigate = useNavigate()
  const [exporting, setExporting] = useState(false)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])
  const { visible } = columns
  const byBox = query.scope === 'container'
  const create = t(
    'Common.Menu',
    'bzss.sea-orders.new',
    tr('Create', '新增海运订单', 'New sea order', 'طلب بحري جديد')
  )
  const unit = byBox
    ? tr('Boxes', '按货柜显示 · 一柜一行', 'One row per container', 'صف لكل حاوية')
    : tr('Orders', '按订单显示 · 一单一行', 'One row per order', 'صف لكل طلب')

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
          lines.push(fields.map((key) => csv(format(row, key, options))).join(','))
        }
        if (seen.size === expected) break
      }
      const url = URL.createObjectURL(
        new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
      )
      const a = document.createElement('a')
      a.href = url
      a.download = byBox ? '海运货柜.csv' : '海运订单.csv'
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
      <span className={styles.total} title={unit} aria-live="polite">
        {ui(byBox ? 'Table.Containers' : 'Table.Orders', { count: total ?? '—' })}
      </span>
      <ColumnSettings key={byBox ? 'box' : 'order'} columns={columns} />
      <Button
        type="text"
        hidden={!can('export')}
        aria-label={ui('Button.Export')}
        title={ui('Button.Export')}
        icon={<DownloadOutlined />}
        onClick={() => void download()}
        loading={exporting}
        disabled={disabled}
      >
        <span className={styles.toolCaption}>{ui('Button.Export')}</span>
      </Button>
      <Button
        type="primary"
        data-action="create"
        hidden={!can('create')}
        aria-label={create}
        title={create}
        icon={<PlusOutlined />}
        onClick={onCreate}
      >
        <span className={styles.fullCreate}>{create}</span>
        <span className={styles.shortCreate}>{ui('Button.Create')}</span>
      </Button>
    </>
  )
}
