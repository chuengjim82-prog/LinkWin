import { useState } from 'react'
import { Alert, Checkbox, Input, Modal } from 'antd'
import type { BillTask, AppliedFields } from '@/types/Doc/Recognition'
import { AttachmentContent } from './AttachmentLink'
import type { Row } from './model'
import type { Draft } from './editor'
import useSeaText from './useSeaText'
import css from './BillReviewModal.module.css'

const fields = [
  'InvoiceNo',
  'InvoiceDate',
  'Exporter',
  'BussType',
  'TransType',
  'DealDetails',
  'Currency',
  'TtlAmount'
]
const limits: Record<string, number> = {
  Exporter: 200,
  DealDetails: 500,
  Currency: 3,
  TtlAmount: 20,
  InvoiceDate: 10
}
type Props = {
  task: BillTask
  file: Row
  draft: Draft
  close: () => void
  apply: (next: Draft, fields: AppliedFields) => void
}
function valid(key: string, value: string) {
  if (!value || value.length > (limits[key] ?? 64)) return false
  if (key === 'Currency') return /^[A-Z]{3}$/.test(value)
  if (key === 'TtlAmount')
    return (
      /^\d{1,15}(\.\d{1,4})?$/.test(value) &&
      Number(value).toFixed(4) ===
        value.split('.')[0] + '.' + (value.split('.')[1] ?? '').padEnd(4, '0')
    )
  if (key === 'InvoiceDate') {
    const date = new Date(value)
    return (
      /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      !isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    )
  }
  return true
}
export default function InvoiceReviewModal({ task, file, draft, close, apply }: Props) {
  const { tr, label, ui } = useSeaText()
  const source = task.result?.Invoice ?? {}
  const [rows, setRows] = useState(() =>
    fields.map((key) => {
      const value = String(source[key] ?? '')
      const old = String(draft.invoice[key] ?? '')
      const conflict =
        (key === 'TtlAmount' &&
          (!source.Currency ||
            (draft.invoice.Currency && draft.invoice.Currency !== source.Currency))) ||
        (key === 'Currency' && draft.invoice.TtlAmount != null && !draft.invoice.Currency)
      return { key, value, old, checked: !old && !conflict && valid(key, value) }
    })
  )
  const selected = rows.filter((r) => r.checked)
  const invoice = { ...draft.invoice }
  for (const { key, value } of selected)
    invoice[key] = key === 'TtlAmount' ? Number(value) : value.trim()
  const wrongCurrency = draft.goods.some(
    (g) => g.Currency && invoice.Currency && g.Currency !== invoice.Currency
  )
  const mismatch = selected.some(
    (r) => r.key === 'TtlAmount' && source.Currency && invoice.Currency !== source.Currency
  )
  const disabled =
    !selected.length ||
    !!wrongCurrency ||
    mismatch ||
    selected.some((r) => !valid(r.key, r.value.trim()))
  const warnings = task.validation?.Warnings ?? []
  return (
    <Modal
      open
      centered
      width="min(1440px, 96vw)"
      title={tr('AiInvoiceTitle', '核对发票识别结果', 'Review invoice', 'مراجعة الفاتورة')}
      okText={tr('AiFill', '确认填入订单', 'Fill order', 'تعبئة الطلب')}
      cancelText={ui('Button.Cancel')}
      okButtonProps={{ disabled }}
      onCancel={close}
      onOk={() => {
        if (!disabled)
          apply(
            { ...draft, invoice },
            { invoice: selected.map((r) => r.key), bill: [], containers: [] }
          )
      }}
    >
      <div className={css.grid}>
        <div className={css.preview}>
          <AttachmentContent
            id={task.formFileId}
            name={String(file.FileNameO || file.FileNameN || 'Invoice.pdf')}
          />
        </div>
        <section className={css.review}>
          <Alert
            showIcon
            type="info"
            title={tr(
              'AiInvoiceNote',
              '仅填入勾选项。请核对发票总额和币种，保存订单后生效。',
              'Check total and currency. Save the order to commit selected fields.',
              'راجع الإجمالي والعملة ثم احفظ الطلب لتأكيد الحقول المختارة.'
            )}
          />
          {!!warnings.length && (
            <Alert
              showIcon
              type="warning"
              title={tr('AiInvoiceCheck', '请人工核对', 'Review manually', 'راجع يدوياً')}
              description={warnings.map((key) => label(key)).join(' · ')}
            />
          )}
          {rows.map((row) => {
            const { key, value, checked, old } = row
            function update(change: Partial<typeof row>) {
              setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...change } : r)))
            }
            return (
              <div key={key} className={css.field}>
                <Checkbox checked={checked} onChange={(e) => update({ checked: e.target.checked })}>
                  {label(key)}
                </Checkbox>
                <div>
                  <Input
                    aria-label={label(key)}
                    value={value}
                    maxLength={limits[key] ?? 64}
                    type={key === 'InvoiceDate' ? 'date' : 'text'}
                    status={checked && !valid(key, value.trim()) ? 'error' : undefined}
                    onChange={(e) =>
                      update({
                        value: key === 'Currency' ? e.target.value.toUpperCase() : e.target.value,
                        checked: !!e.target.value.trim()
                      })
                    }
                  />
                  {old && old !== value && (
                    <small className={css.warn}>
                      {tr('AiInvoiceOld', '原值', 'Current', 'القيمة الحالية')} · {old}
                    </small>
                  )}
                </div>
              </div>
            )
          })}
          {(wrongCurrency || mismatch) && (
            <Alert
              showIcon
              type="warning"
              title={tr(
                'AiInvoiceCurrency',
                '币种与商品或识别金额不一致，请核对后再填入',
                'Currency differs from goods or recognized total. Check before applying.',
                'العملة لا تتطابق مع البضائع أو المبلغ المستخرج.'
              )}
            />
          )}
        </section>
      </div>
    </Modal>
  )
}
