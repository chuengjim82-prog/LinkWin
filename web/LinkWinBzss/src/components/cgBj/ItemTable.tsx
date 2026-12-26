import { useFunctionAccess } from '@shared/useFunctionAccess'
import useLanguage from '@shared/i18n/useLanguage'
import useQuoteText from '@/i18n/useQuoteText'
import { Button, Popconfirm } from 'antd'
import { DeleteOutlined, DownOutlined, EditOutlined } from '@ant-design/icons'
import DataList from '@shared/components/DataList'
import useFeeName from '@/components/useFeeName'
import useQuoteFees, { type FeeScope } from '@/components/useQuoteFees'
import type { ItemValues } from '@/types/bjItems'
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
  edit: (row: T) => void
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
  edit,
  remove
}: Props<T>) {
  const text = useQuoteText()
  const can = useFunctionAccess()
  const { base } = useLanguage()
  const quantityWidth = base === 'zh' ? 82 : 116
  const switchWidth = base === 'zh' ? 64 : 130
  const unit: Field<T> = {
    key: 'unit',
    title: text('Unit'),
    width: 74,
    kind: 'text',
    max: 50
  }
  const { feeName } = useFeeName()
  const fees = useQuoteFees(scope)
  const names = new Map(scope.fees.map((f) => [f.id, feeName(f)]))
  const actionsDisabled = blocked || editor.deletingId != null
  const current = editor.draft?.original
  const options = fees.options
  if (current && !options.some((o) => o.value === current.feeItemId)) {
    const label = names.get(current.feeItemId) || '#' + current.feeItemId
    options.unshift({
      value: current.feeItemId,
      label,
      searchText: label,
      unit: current.unit
    })
  }
  const currencyField: Field<T> = {
    key: 'currency',
    title: text('Money'),
    width: 100,
    kind: 'currency'
  }
  const fields: Field<T>[] = [
    {
      key: 'feeItemId',
      title: text('Fee'),
      kind: 'select',
      width: 134,
      display: (row) => names.get(row.feeItemId) || String(row.feeItemId),
      options: fees.error ? [] : options,
      loading: fees.loading,
      loadError: fees.error,
      retry: fees.retry,
      pick: (row, feeItemId) => ({
        ...row,
        feeItemId,
        unit: options.find((o) => o.value === feeItemId)?.unit ?? ''
      }),
      requiredUnit: unit
    },
    unit,
    { key: 'begQty', title: text('From'), width: quantityWidth, kind: 'integer', align: 'right' },
    { key: 'endQty', title: text('To'), width: quantityWidth, kind: 'integer', align: 'right' },
    {
      key: 'price',
      title: text('UnitPrice'),
      align: 'right',
      width: 108,
      kind: 'decimal',
      display: (row) => (Number.isFinite(row.price) ? priceFormat.format(row.price) : '—')
    },
    currencyField,
    { key: 'withTax', title: text('WithTax'), width: switchWidth, kind: 'switch', align: 'center' },
    { key: 'taxRate', title: text('TaxRate'), width: 120, kind: 'decimal', align: 'right' },
    { key: 'isPayOn', title: text('PaidFor'), width: switchWidth, kind: 'switch', align: 'center' }
  ]
  // 仅合并展示，Tab 导航和失焦保存仍按独立字段处理。
  const cells = inlineColumns(rows, fields, editor)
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
              {cell.render(row)}
              <div className={styles.currency}>
                {currency.render(row)}
                <button
                  type="button"
                  aria-label="展开币种列表"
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
    <div className={styles.itemGrid}>
      <DataList<T>
        dataSource={rows}
        // 送审等待明细失焦保存时，由编辑器锁定输入。此时整表 inert 会阻止失败后恢复焦点。
        interactionBlocked={blocked && !editor.draft}
        columns={columns}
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
              aria-label={text('EditLine')}
              title={text('EditLine')}
              disabled={actionsDisabled}
              icon={<EditOutlined />}
              onClick={() => edit(row)}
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
  )
}
