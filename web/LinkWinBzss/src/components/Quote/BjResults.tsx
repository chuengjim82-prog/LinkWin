import type { ReactNode } from 'react'
import { Empty } from 'antd'
import DataList, { type ListColumn, type ListProps } from '@shared/components/DataList'
import useLanguage from '@shared/i18n/useLanguage'
import useQuoteText from '@/i18n/useQuoteText'
import type { PurchaseQuote } from '@/types/FinsCg/BjInfo'
import { useSettlementOptions } from './quoteOptions'
import styles from './BjResults.module.css'

export type ListRecord = Pick<PurchaseQuote, 'id' | 'bjCode' | 'bjName'> &
  Partial<PurchaseQuote> & {
    isActived?: boolean
    customerId?: number
  }

type Named = { id: number; displayName: string }
export type QuoteLayout = {
  columnKeys: readonly string[]
  primaryKeys: readonly string[]
  cardClass: string | undefined
}

type Props<Row extends ListRecord> = Omit<ListProps<Row>, 'columns'> & {
  layout?: QuoteLayout
  purchase: boolean
  template: boolean
  partnerName: (id: number) => string
  types: Named[]
  products: Named[]
  kinds: Named[]
  title: string
}

function named(options: Named[], id: number | null | undefined, fallback = '—') {
  return options.find((entry) => entry.id === id)?.displayName || id || fallback
}

function QuoteCard<Row extends ListRecord>({
  row,
  columns,
  actions,
  primaryKeys
}: {
  primaryKeys: readonly string[]
  row: Row
  columns: ListColumn<Row>[]
  actions: ReactNode
}) {
  const { ui } = useLanguage()
  const status = columns.find(({ key }) => key === 'statuss' || key === 'isActived')
  const primary = columns.filter(({ key }) => primaryKeys.includes(key))
  const extra = columns.filter(
    (col) =>
      col !== status && col.key !== 'bjCode' && col.key !== 'bjName' && !primary.includes(col)
  )
  function values(fields: ListColumn<Row>[]) {
    return (
      <dl>
        {fields.map(({ key, title, render }) => (
          <div key={key}>
            <dt>{title}</dt>
            <dd>{render(row)}</dd>
          </div>
        ))}
      </dl>
    )
  }
  return (
    <>
      <header>
        <strong>{row.bjName}</strong>
        {status && (
          <span className={styles.status} data-pending={row.statusi === 2}>
            {status.key === 'isActived'
              ? ui(row.isActived ? 'Form.Enabled' : 'Form.Disabled')
              : status.render(row)}
          </span>
        )}
      </header>
      <bdi dir="ltr" className={styles.code}>
        {row.bjCode}
      </bdi>
      {values(primary)}
      <footer>
        <details>
          <summary>{ui('Button.More')}</summary>
          {values(extra)}
        </details>
        <div className={styles.actions}>{actions}</div>
      </footer>
    </>
  )
}

// 销售列表和窄屏采购列表共用展示列。桌面采购仍由逐格编辑器控制焦点和保存。
export default function BjResults<Row extends ListRecord>({
  layout,
  purchase,
  template,
  types,
  products,
  kinds,
  partnerName,
  title,
  ...props
}: Props<Row>) {
  const { ui, base } = useLanguage()
  const text = useQuoteText()
  const settlements = useSettlementOptions()
  const partnerField = purchase ? 'supplierId' : 'customerId'
  const columns: ListColumn<Row>[] = [
    {
      key: 'bjCode',
      title: text(template ? 'TemplateCode' : 'QuoteCode'),
      width: 180,
      render: (row) => row.bjCode
    },
    {
      key: 'bjName',
      title: text(template ? 'TemplateName' : 'QuoteName'),
      width: 208,
      render: (row) => row.bjName
    }
  ]
  if (!template)
    columns.push({
      key: partnerField,
      title: text(purchase ? 'Supplier' : 'Customer'),
      width: 180,
      render: (row) => {
        const id = row[partnerField]
        return id == null ? '—' : partnerName(id)
      }
    })
  columns.push(
    {
      key: 'servKindId',
      title: text('Kind'),
      width: 135,
      render: (row) => named(kinds, row.servKindId)
    },
    {
      key: 'servTypeId',
      title: text('Type'),
      width: 130,
      render: (row) => named(types, row.servTypeId)
    },
    {
      key: 'servNameId',
      title: text('Product'),
      width: 150,
      render: (row) => named(products, row.servNameId, text('Required'))
    }
  )
  if (template)
    columns.push({
      key: 'isActived',
      title: ui('Button.Enable'),
      width: 110,
      render: (row) => ui(row.isActived ? 'Form.Yes' : 'Form.No')
    })
  else
    columns.push(
      {
        key: 'settType',
        title: text('Settlement'),
        width: 128,
        render: (row) =>
          settlements.find((item) => item.value === row.settType)?.label ?? row.settType ?? '—'
      },
      {
        key: 'currency',
        title: text('Currency'),
        width: 108,
        render: (row) => row.currency ?? '—'
      },
      {
        key: 'quoDate',
        title: text('QuoteDate'),
        width: 120,
        render: (row) => <bdi dir="ltr">{row.quoDate?.slice(0, 10) || '—'}</bdi>
      },
      { key: 'statuss', title: ui('Form.Status'), width: 120, render: (row) => row.statuss || '—' }
    )
  columns.push({
    key: 'remark',
    title: text('Remark'),
    width: 190,
    render: (row) => row.remark || '—'
  })
  const shown = layout
    ? layout.columnKeys.flatMap((key) => columns.filter((c) => c.key === key))
    : columns
  const primary = layout?.primaryKeys ?? ['supplierId', 'customerId', 'servNameId', 'quoDate']
  return (
    <DataList<Row>
      {...props}
      stickyHeader
      columns={shown}
      cardClassName={layout?.cardClass ?? styles.card}
      cardContent={(row, actions) => (
        <QuoteCard row={row} columns={shown} primaryKeys={primary} actions={actions} />
      )}
      empty={
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={base === 'zh' ? '暂无' + title : ui('Button.Empty')}
        />
      }
    />
  )
}
