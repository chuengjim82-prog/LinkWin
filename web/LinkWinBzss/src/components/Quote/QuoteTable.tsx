import useQuoteText from '@/i18n/useQuoteText'
import styles from './InlineCells.module.css'
import { Button, Select, type SelectProps } from 'antd'
import useLanguage from '@shared/i18n/useLanguage'
import { canUseTemplate, hasQuoteItems } from '@/api/FinsCg/BjInfo'
import { usePartnerSearch } from '@/components/usePartners'
import type { PurchaseQuote } from '@/types/FinsCg/BjInfo'
import type { Field } from './fields'
import InfoTable, { type InfoTableProps } from './InfoTable'
import { currencyOption, useSettlementOptions, templateLabel } from './quoteOptions'
import useServiceFields from './useServiceFields'

// 搜索和滚动分页与筛选栏相互独立，选中项不在第一页时也能回显名称。
function SupplierSelect({ value, onOpenChange, ...props }: SelectProps<number | string>) {
  const text = useQuoteText()
  const partner = usePartnerSearch('supplier', typeof value === 'number' ? value : undefined)
  return (
    <Select<number | string>
      {...props}
      {...partner.props}
      value={value}
      notFoundContent={
        partner.failed ? (
          <Button
            type="link"
            onMouseDown={(event) => event.preventDefault()}
            onClick={partner.retry}
          >
            {text('Retry')}
          </Button>
        ) : partner.props.loading ? (
          text('Loading')
        ) : (
          props.notFoundContent
        )
      }
      onOpenChange={(open) => {
        partner.props.onOpenChange(open)
        onOpenChange?.(open)
      }}
    />
  )
}

export default function QuoteTable(props: InfoTableProps<PurchaseQuote>) {
  const { ui } = useLanguage()
  const text = useQuoteText()
  const settTypes = useSettlementOptions()
  const { templates, currencies, partnerName, editor } = props
  const { fields: serviceFields, lock, productField } = useServiceFields(props, hasQuoteItems)
  const active = editor.draft?.row
  const byId = new Map(templates.rows.map((t) => [t.id, t]))
  const fields: Field<PurchaseQuote>[] = [
    { key: 'bjCode', title: text('QuoteCode'), kind: 'text', max: 50, width: 178 },
    { key: 'bjName', title: text('QuoteName'), kind: 'text', max: 250, width: 206 },
    {
      key: 'supplierId',
      title: text('Supplier'),
      kind: 'select',
      width: 202,
      component: SupplierSelect,
      options: [],
      display: (row) => partnerName(row.supplierId)
    },
    {
      key: 'cgBjTplId',
      title: text('Template'),
      kind: 'select',
      width: 196,
      display: (row) => {
        const template = byId.get(row.cgBjTplId)
        return template ? templateLabel(template) : String(row.cgBjTplId ?? '')
      },
      // 模板会同时改写业务类型。未完成明细检查时，不能通过它绕过类型锁定。
      options:
        lock.result?.locked == null
          ? []
          : templates.rows.map((item) => ({
              value: item.id,
              label: templateLabel(item),
              disabled: !canUseTemplate(item, lock.result?.locked ? active?.servKindId : undefined)
            })),
      loading: !lock.result || templates.props.loading,
      loadError: lock.result?.error || templates.error,
      retry: lock.result?.error ? lock.retry : templates.retry,
      requiredProduct: productField,
      pick: (row, cgBjTplId) => {
        const template = byId.get(cgBjTplId)
        if (!template) return row
        return {
          ...row,
          cgBjTplId,
          servKindId: template.servKindId,
          servTypeId: template.servTypeId || 0,
          servNameId: template.servNameId || null
        }
      }
    },
    ...serviceFields,
    {
      key: 'settType',
      title: text('Settlement'),
      kind: 'select',
      width: 112,
      options: settTypes,
      display: (row) => settTypes.find((s) => s.value === row.settType)?.label ?? row.settType
    },
    {
      key: 'currency',
      title: text('Currency'),
      kind: 'select',
      width: 130,
      options: currencies.rows.map(currencyOption),
      loading: currencies.props.loading,
      loadError: currencies.error,
      retry: currencies.retry
    },
    { key: 'quoDate', title: text('QuoteDate'), kind: 'date', width: 172 },
    { key: 'begDate', title: ui('Form.StartDate'), kind: 'date', width: 172 },
    { key: 'endDate', title: ui('Form.EndDate'), kind: 'date', width: 172 },
    { key: 'remark', title: text('Remark'), kind: 'remark', max: 255, width: 200 }
  ]
  return (
    <InfoTable
      {...props}
      fields={fields}
      status={{
        key: 'statuss',
        title: ui('Form.Status'),
        width: 100,
        render: (row) => (
          <span className={styles.status} data-pending={row.statusi === 2}>
            {row.statuss}
          </span>
        )
      }}
    />
  )
}
