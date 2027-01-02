import { useState } from 'react'
import useBatchPricing, { applyPricing } from './useBatchPricing'
import ItemDialog from './ItemDialog'
import { useFunctionAccess } from '@shared/useFunctionAccess'
import useLanguage from '@shared/i18n/useLanguage'
import useQuoteText, { getQuoteText } from '@/i18n/useQuoteText'
import { Button, Popconfirm, Select } from 'antd'
import { DeleteOutlined, DownOutlined, EditOutlined } from '@ant-design/icons'
import useEditorDrawer from '@shared/components/useEditorDrawer'
import DataList from '@shared/components/DataList'
import useFeeName from '@/components/useFeeName'
import type { FeeScope } from './useQuoteFees'
import type { ItemValues } from '@/types/Common/BjItem'
import type { Field } from './fields'
import { inlineColumns, InlineActions } from './InlineCells'
import type { InlineEdit } from './useInlineEdit'
import styles from './InlineCells.module.css'

type Item = ItemValues & { id: number }
type Props<T extends Item> = {
  blocked?: boolean
  rows: T[]
  scope: FeeScope
  editor: InlineEdit<T>
  remove: (row: T) => Promise<void>
}

const priceFormat = new Intl.NumberFormat('zh-CN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 3
})

export default function ItemTable<T extends Item>({
  blocked,
  rows,
  scope,
  editor,
  remove
}: Props<T>) {
  const desktop = useEditorDrawer()
  const text = useQuoteText()
  const can = useFunctionAccess()
  const { base } = useLanguage()
  const switchWidth = base === 'zh' ? 64 : 130
  const { feeName } = useFeeName()
  const names = new Map(scope.fees.map((f) => [f.id, feeName(f)]))
  const [dialog, setDialog] = useState<{ id: number; field: 'tiers' | 'routes' | 'remark' }>()
  const current = dialog && rows.find((row) => row.id === dialog.id)
  const actionsDisabled = blocked || editor.deletingId != null || !!editor.batchTask
  function open(row: T, field: 'tiers' | 'routes' | 'remark') {
    editor.run(() => setDialog({ id: row.id, field }))
  }
  function change(row: T, target: 'RecMethod' | 'PriceMode', value: number) {
    if (target === 'PriceMode' && value === 4) return open(row, 'routes')
    if (target === 'PriceMode' && value === 3) return open(row, 'tiers')
    editor.runRow(row, (original) => {
      const updated = applyPricing(original, target, { value })
      if (updated === original) return
      editor.saveDirect(updated, original, {
        key: target === 'RecMethod' ? 'recMethod' : 'priceMode',
        title: text(target),
        kind: 'integer',
        width: 116
      })
    })
  }
  const direct = editor.draft?.direct ? editor.draft.row : undefined
  const preview = (row: T) => (direct?.id === row.id ? direct : row)
  const batch = useBatchPricing(rows, editor, actionsDisabled)
  const { methods, modes, loading } = batch.options
  const currencyField: Field<T> = {
    key: 'currency',
    title: text('Money'),
    width: 100,
    kind: 'currency'
  }
  const fields: Field<T>[] = [
    {
      key: 'price',
      skip: (row) => row.priceMode !== 2,
      title: text('UnitPrice'),
      align: 'right',
      width: 108,
      kind: 'decimal',
      display: (row) => (Number.isFinite(row.price) ? priceFormat.format(row.price) : '—')
    },
    currencyField,
    { key: 'withTax', title: text('WithTax'), width: switchWidth, kind: 'switch', align: 'center' },
    { key: 'taxRate', title: text('TaxRate'), width: 120, kind: 'decimal', align: 'right' }
  ]
  // 仅合并展示，Tab 导航和失焦保存仍按独立字段处理。
  const cells = inlineColumns(rows, fields, editor)
  // 费用和单位只用于展示，不加入行内编辑的 Tab 顺序。
  cells.splice(
    1,
    0,
    {
      key: 'feeItemId',
      title: text('Fee'),
      width: 134,
      render: (row) => names.get(row.feeItemId) || '#' + row.feeItemId
    },
    { key: 'unit', title: text('Unit'), width: 74, render: (row) => row.unit },
    {
      key: 'recMethod',
      title: text('RecMethod'),
      header: batch.header('RecMethod'),
      width: base === 'zh' ? 116 : 170,
      render: (row) => (
        <Select
          style={{ width: '100%' }}
          aria-label={text('RecMethod')}
          value={preview(row).recMethod}
          loading={loading}
          disabled={actionsDisabled || !!direct}
          options={methods}
          onChange={(value: number) => change(row, 'RecMethod', value)}
        />
      )
    },
    {
      key: 'priceMode',
      title: text('PriceMode'),
      header: batch.header('PriceMode'),
      width: base === 'zh' ? 116 : 170,
      render: (row) => (
        <Select
          style={{ width: '100%' }}
          aria-label={text('PriceMode')}
          value={preview(row).priceMode}
          loading={loading}
          disabled={actionsDisabled || !!direct || preview(row).recMethod === 1}
          options={modes.filter((o) =>
            preview(row).recMethod === 1 ? o.value === 1 : o.value !== 1
          )}
          onChange={(value: number) => change(row, 'PriceMode', value)}
        />
      )
    }
  )
  const currency = cells.find((cell) => cell.key === 'currency')
  const currencyDraft = editor.draft?.field.kind === 'currency' ? editor.draft : undefined
  const columns = cells
    .filter((cell) => cell !== currency)
    .map((cell) => {
      if (cell.key === 'price' && currency) {
        return {
          ...cell,
          align: 'center' as const,
          width: 208,
          render: (row: T) => (
            <div className={styles.pricing}>
              {row.priceMode === 4 ? (
                <Button type="link" disabled={actionsDisabled} onClick={() => open(row, 'routes')}>
                  {text('Routes', { count: row.routes.length })}
                </Button>
              ) : row.priceMode === 3 ? (
                <Button type="link" disabled={actionsDisabled} onClick={() => open(row, 'tiers')}>
                  {text('Tiers', { count: row.tiers.length })}
                </Button>
              ) : row.priceMode === 1 ? (
                <span>0.00</span>
              ) : (
                cell.render(row)
              )}
              <div className={styles.currency}>
                {currency.render(row)}
                <button
                  type="button"
                  aria-label={getQuoteText('CurrencyList')}
                  aria-expanded={currencyDraft?.row.id === row.id && !!currencyDraft.open}
                  disabled={actionsDisabled || editor.draft?.saving}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    if (currencyDraft?.row.id === row.id) editor.dropdown(!currencyDraft.open)
                    else editor.start(row, currencyField, 'dropdown')
                  }}
                >
                  <DownOutlined aria-hidden />
                </button>
              </div>
            </div>
          )
        }
      }
      if (cell.key === 'taxRate') {
        return {
          ...cell,
          title: 'VAT',
          align: 'center' as const,
          render: (row: T) => (
            <div className={styles.rate}>
              {cell.render(row)}
              <span>%</span>
            </div>
          )
        }
      }
      return cell
    })
  return (
    <>
      {desktop && (
        <div className={styles.itemGrid}>
          <DataList<T>
            selectionColumn={batch.selectionColumn}
            dataSource={rows}
            // 送审等待明细失焦保存时，由编辑器锁定输入。此时整表 inert 会阻止失败后恢复焦点。
            interactionBlocked={!!editor.batchTask || (blocked && !editor.draft)}
            columns={columns.map((column) => ({
              ...column,
              render: (row: T) => {
                const saved = editor.lastChange
                const highlight =
                  saved?.updated === row &&
                  !editor.draft?.saving &&
                  (saved.field.key === column.key ||
                    (saved.field.key === 'currency' && column.key === 'price'))
                return (
                  <>
                    {column.render(preview(row))}
                    {highlight && <span hidden className={styles.savedCell} />}
                  </>
                )
              }
            }))}
            stickyHeader
            scrollListOnly
            selectedId={editor.draft?.row.id}
            actionWidth={110}
            fixedActionWidth
            actions={(row) => (
              <InlineActions editor={editor} id={row.id}>
                <Button
                  type="text"
                  size="small"
                  aria-label={text('EditNote')}
                  title={text('EditNote')}
                  disabled={actionsDisabled}
                  icon={<EditOutlined />}
                  onClick={() => open(row, 'remark')}
                />
                {can('delete') && (
                  <Popconfirm title={text('ConfirmRemoval')} onConfirm={() => void remove(row)}>
                    <Button
                      type="text"
                      size="small"
                      danger
                      icon={<DeleteOutlined />}
                      aria-label={text('DeleteLine')}
                      title={text('DeleteLine')}
                      disabled={actionsDisabled}
                      loading={editor.deletingId === row.id}
                    />
                  </Popconfirm>
                )}
              </InlineActions>
            )}
          />
        </div>
      )}
      {batch.modal}
      {dialog && current && (
        <ItemDialog
          row={current}
          field={dialog.field}
          name={names.get(current.feeItemId) || '#' + current.feeItemId}
          editor={editor}
          close={() => setDialog(undefined)}
        />
      )}
    </>
  )
}
