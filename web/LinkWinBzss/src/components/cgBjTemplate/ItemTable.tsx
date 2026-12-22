import { Button, Popconfirm } from 'antd'
import { DeleteOutlined, EditOutlined } from '@ant-design/icons'
import DataList from '@shared/components/DataList'
import useFeeName from '@/components/useFeeName'
import useQuoteFees, { type FeeScope } from '@/components/useQuoteFees'
import type { PurchaseTemplateItem } from '@/types/cgBjTemplate'
import type { Field } from './fields'
import { inlineColumns, InlineActions } from './InlineCells'
import type { InlineEdit } from './useInlineEdit'
import styles from './InlineCells.module.css'

type Product = { id: number; displayName: string }
type Props = {
  rows: PurchaseTemplateItem[]
  products: Product[]
  available: Product[]
  optionsState: 'loading' | 'ready' | 'failed'
  retryOptions: () => void
  scope: FeeScope
  editor: InlineEdit<PurchaseTemplateItem>
  edit: (row: PurchaseTemplateItem) => void
  remove: (row: PurchaseTemplateItem) => Promise<void>
}

const unit: Field<PurchaseTemplateItem> = {
  key: 'unit',
  title: '单位',
  width: 74,
  kind: 'text',
  max: 50
}
const priceFormat = new Intl.NumberFormat('zh-CN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 3
})

export default function ItemTable({
  rows,
  products,
  available,
  optionsState,
  retryOptions,
  scope,
  editor,
  edit,
  remove
}: Props) {
  const { feeName } = useFeeName()
  const fees = useQuoteFees(scope)
  const productNames = new Map(products.map((p) => [p.id, p.displayName]))
  const names = new Map(scope.fees.map((f) => [f.id, feeName(f)]))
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
  const fields: Field<PurchaseTemplateItem>[] = [
    {
      key: 'servNameId',
      title: '产品服务',
      kind: 'select',
      width: 134,
      loading: optionsState === 'loading',
      loadError: optionsState === 'failed' ? '产品服务加载失败' : undefined,
      retry: retryOptions,
      display: (row) => productNames.get(row.servNameId) || String(row.servNameId),
      options: available.map((p) => ({ value: p.id, label: p.displayName }))
    },
    {
      key: 'feeItemId',
      title: '费用项目',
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
    { key: 'begQty', title: '数量从', width: 82, kind: 'integer' },
    { key: 'endQty', title: '数量至', width: 82, kind: 'integer' },
    {
      key: 'price',
      title: '单价',
      width: 108,
      kind: 'decimal',
      display: (row) => (Number.isFinite(row.price) ? priceFormat.format(row.price) : '—')
    },
    { key: 'currency', title: '币种', width: 84, kind: 'decimal' },
    { key: 'taxRate', title: '税率', width: 82, kind: 'decimal' },
    { key: 'withTax', title: '含税', width: 64, kind: 'switch' },
    { key: 'isPayOn', title: '代缴', width: 64, kind: 'switch' },
    { key: 'remark', title: '备注', width: 136, kind: 'remark', max: 255 }
  ]
  return (
    <div className={styles.grid}>
      <DataList<PurchaseTemplateItem>
        dataSource={rows}
        columns={inlineColumns(rows, fields, editor)}
        stickyHeader
        selectedId={editor.draft?.row.id}
        actionWidth={110}
        actions={(row) => (
          <InlineActions editor={editor} id={row.id}>
            <Button
              type="text"
              size="small"
              aria-label="编辑明细"
              title="编辑明细"
              disabled={editor.deletingId != null}
              icon={<EditOutlined />}
              onClick={() => edit(row)}
            />
            <Popconfirm title="确认删除这条明细？" onConfirm={() => void remove(row)}>
              <Button
                type="text"
                size="small"
                danger
                icon={<DeleteOutlined />}
                aria-label="删除明细"
                title="删除明细"
                disabled={editor.deletingId != null}
                loading={editor.deletingId === row.id}
              />
            </Popconfirm>
          </InlineActions>
        )}
      />
    </div>
  )
}
