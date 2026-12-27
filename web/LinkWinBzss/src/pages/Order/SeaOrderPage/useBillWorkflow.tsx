import { useRef } from 'react'
import { Button, Space, message } from 'antd'
import type { Detail, Row, Options } from './model'
import type { Draft } from './editor'
import { applied } from '@/api/Doc/Recognition'
import type { AppliedFields } from '@/types/Doc/Recognition'
import RecognitionMenu from './RecognitionMenu'
import InvoiceReviewModal from './InvoiceReviewModal'
import { isBill, isInvoice, useBillTask } from './useBillTask'
import BillReviewModal from './BillReviewModal'
import useSeaText from './useSeaText'

export default function useBillWorkflow(
  d: Detail | undefined,
  draft: Draft,
  o: Options,
  busy: boolean,
  reload: () => void,
  onFill: (next: Draft, tab: 'bill' | 'invoice') => void
) {
  const bill = useRecognition('BL', d, draft, o, busy, reload, (next) => onFill(next, 'bill'))
  const invoice = useRecognition('Invoice', d, draft, o, busy, reload, (next) =>
    onFill(next, 'invoice')
  )
  return {
    uploaded: (file: Row) => (isInvoice(file) ? invoice : bill).uploaded(file),
    recognition: (row: Row) => (isInvoice(row) ? invoice : bill).recognition(row),
    afterSave: () => Promise.all([bill.afterSave(), invoice.afterSave()]),
    modal: (
      <>
        {bill.modal}
        {invoice.modal}
      </>
    ),
    error: [bill.error, invoice.error].filter(Boolean).join(' · ')
  }
}
function useRecognition(
  kind: 'Invoice' | 'BL',
  d: Detail | undefined,
  draft: Draft,
  o: Options,
  busy: boolean,
  reload: () => void,
  onFill: (next: Draft) => void
) {
  const matches = kind === 'Invoice' ? isInvoice : isBill
  const ReviewModal = kind === 'Invoice' ? InvoiceReviewModal : BillReviewModal
  const { tr } = useSeaText()
  const ai = useBillTask(d, kind)
  const receipt = useRef<{ id: number; fields: AppliedFields; fileId: number } | null>(null)

  async function afterSave() {
    const pendingApply = receipt.current
    if (
      pendingApply &&
      d?.files.some((f) => matches(f) && f.FormFileId === pendingApply.fileId) &&
      draft.create.ServNameId === d.header.ServNameId
    ) {
      try {
        await applied(pendingApply.id, pendingApply.fields, String(d.header.RowVer))
        receipt.current = null
      } catch {
        message.warning(
          tr(
            'AiReceipt',
            '订单已保存，识别采用记录未同步',
            'Order saved. Recognition status was not updated.',
            'حُفظ الطلب لكن لم تتحدث حالة التعرف.'
          )
        )
      }
    }
  }
  function uploaded(file: Row) {
    if (matches(file)) {
      receipt.current = null
      ai.run(file, true, true)
    }
  }
  const recognition = (row: Row) =>
    matches(row) ? (
      <Space wrap>
        <Button
          disabled={busy}
          loading={ai.file?.Id === row.Id && ai.work?.pending}
          onClick={() => {
            if (ai.file?.Id === row.Id && ai.work?.task?.result) ai.show(true)
            else ai.run(row, ai.work?.task?.statusi === 3)
          }}
        >
          {ai.file?.Id === row.Id && ai.work?.pending
            ? tr('AiBusy', '识别中', 'Recognizing', 'جارٍ التعرف')
            : ai.file?.Id === row.Id && ai.work?.task?.result
              ? ai.work.previous
                ? tr(
                    'AiPrevious',
                    '核对上次成功结果',
                    'Review previous result',
                    'مراجعة النتيجة السابقة'
                  )
                : tr('AiShow', '核对结果', 'Review result', 'مراجعة النتيجة')
              : tr('AiRead', '智能识别', 'Recognize', 'التعرف الذكي')}
        </Button>
        {d && (
          <RecognitionMenu
            key={String(row.FormFileId)}
            source={{
              businessId: Number(d.header.Id),
              attachmentId: Number(row.Id),
              formFileId: Number(row.FormFileId)
            }}
            disabled={busy || !!ai.work?.pending}
            run={(code) => ai.run(row, true, false, code)}
          />
        )}
      </Space>
    ) : null

  const modal = (
    <>
      {ai.work?.open &&
        ai.work.task?.result &&
        ai.file &&
        !busy &&
        draft.create.ServNameId === d?.header.ServNameId && (
          <ReviewModal
            key={ai.work.task.id}
            task={ai.work.task}
            file={ai.file}
            draft={draft}
            options={{
              ...o,
              consignees: ai.work.consignees ?? o.consignees,
              carriers: ai.work.carriers ?? o.carriers,
              ports: ai.work.ports ?? o.ports
            }}
            onCarrierCreated={(row: Row) => {
              ai.remember(row, 'carriers')
              reload()
            }}
            onPortCreated={(row: Row) => {
              ai.remember(row, 'ports')
              reload()
            }}
            onCreated={(row: Row) => {
              ai.remember(row)
              reload()
            }}
            close={() => ai.show(false)}
            apply={(next, fields) => {
              if (!ai.work?.task || busy) return
              receipt.current = { id: ai.work.task.id, fields, fileId: ai.work.task.formFileId }
              if (
                fields.bill.includes('ConsigneeId') &&
                !o.consignees.some((r) => Number(r.Id) === next.bill.ConsigneeId)
              )
                reload()
              onFill(next)
              ai.show(false)
              message.success(
                tr(
                  'AiFilled',
                  '已填入草稿，请核对并保存订单',
                  'Draft filled. Review and save the order.',
                  'تمت التعبئة. راجع الطلب واحفظه.'
                )
              )
            }}
          />
        )}
    </>
  )
  return { afterSave, modal, recognition, uploaded, error: ai.work?.error }
}
