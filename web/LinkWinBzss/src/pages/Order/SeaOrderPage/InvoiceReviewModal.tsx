import { useState } from 'react'
import { Alert, Checkbox, Input, Modal } from 'antd'
import type { BillTask, AppliedFields } from '@/types/Doc/Recognition'
import { AttachmentContent } from './AttachmentLink'
import type { Row } from './model'
import { documentLimits, partyWarning, type Draft } from './editor'
import useSeaText from './useSeaText'
import css from './BillReviewModal.module.css'

const fields = ['InvoiceNo', 'InvoiceDate', 'ExporterName', 'Currency', 'TtlAmount']
const limits: Record<string, number> = {
  ...documentLimits,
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
      // 历史识别快照使用 Exporter，采用回执始终提交新字段名。
      const value = String(source[key] ?? (key === 'ExporterName' ? source.Exporter : null) ?? '')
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
  const warnings = (task.validation?.Warnings ?? []).filter((key) => fields.includes(key))
  return (
    <Modal
      open
      centered
      width="min(1440px, 96vw)"
      title={tr('AiInvoiceTitle', '核对发票识别结果', 'Review invoice', 'مراجعة الفاتورة')}
      okText={tr('AiFillSave', '确认填入并保存', 'Apply and save', 'تعبئة وحفظ')}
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
              'AiInvoiceSaveNote',
              '请核对金额和币种。确认后将填入勾选项，并保存整单所有修改.',
              'Check the amount and currency. Confirming applies the selected fields and saves all changes to this order.',
              'راجع المبلغ والعملة. عند التأكيد تُملأ الحقول المحددة وتُحفظ جميع تغييرات الطلب.'
            )}
          />
          {!!warnings.length && (
            <Alert
              showIcon
              type="warning"
              title={tr('AiInvoiceCheck', '请人工核对', 'Review manually', 'راجع يدوياً')}
              description={warnings
                .map((key) => label(key === 'Exporter' ? 'ExporterName' : key))
                .join(' · ')}
            />
          )}
          {rows.map((row) => {
            const { key, value, checked, old } = row
            const warning = partyWarning(key, value, draft)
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
                    status={
                      checked && !valid(key, value.trim())
                        ? 'error'
                        : warning
                          ? 'warning'
                          : undefined
                    }
                    onChange={(e) =>
                      update({
                        value: key === 'Currency' ? e.target.value.toUpperCase() : e.target.value,
                        checked: !!e.target.value.trim()
                      })
                    }
                  />
                  {warning && <small className={css.warn}>{warning}</small>}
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
