import BillCarrier from './BillCarrier'
import BillPort from './BillPort'
import BillConsignee from './BillConsignee'
import { useState } from 'react'
import { Alert, Checkbox, Input, InputNumber, Modal, Select, Tabs, Tag } from 'antd'
import type { BillTask, AppliedFields } from '@/types/Doc/Recognition'
import { seaText } from '@/i18n/seaText'
import { AttachmentContent } from './AttachmentLink'
import { option, orderDetails, type Options, type Row, type Value } from './model'
import { documentLimits, partyWarning, type Draft } from './editor'
import {
  carrierMatches,
  byEnglishName,
  portEvidence,
  portMatches,
  makeReview,
  mergeReview,
  numberKey,
  valid,
  type Candidate,
  type ReviewBox
} from './billReview'
import useSeaText from './useSeaText'
import css from './BillReviewModal.module.css'

type Props = {
  task: BillTask
  file: Row
  draft: Draft
  options: Options
  onCreated: (row: Row) => void
  onCarrierCreated: (row: Row) => void
  onPortCreated: (row: Row) => void
  close: () => void
  apply: (next: Draft, fields: AppliedFields) => void
}
function useWarningText() {
  const { label, tr } = useSeaText()
  function warningText(code: string) {
    const [kind, key] = code.split('.')
    if (kind === 'Mismatch')
      return (
        label(key) +
        ' · ' +
        tr(
          'AiMismatch',
          '总数与分柜合计不符',
          'Total differs from containers',
          'الإجمالي لا يطابق الحاويات'
        )
      )
    if (kind === 'Unverified')
      return (
        label(key) +
        ' · ' +
        tr('AiUnverified', '分柜数据不全', 'Incomplete container data', 'بيانات الحاويات ناقصة')
      )
    if (kind === 'MissingWaybillNo')
      return tr('AiMissingBill', '缺少提单号', 'Missing bill number', 'رقم البوليصة مفقود')
    if (kind === 'MissingContainers')
      return tr('AiMissingBoxes', '未识别到货柜', 'No containers found', 'لم يتم العثور على حاويات')
    const index = /^Containers\[(\d+)\]$/.exec(kind)?.[1]
    if (!index) return code
    return (
      '#' +
      (Number(index) + 1) +
      ' · ' +
      (key === 'Duplicate'
        ? tr('AiDuplicate', '柜号重复', 'Duplicate container number', 'رقم حاوية مكرر')
        : tr('AiInvalidBox', '柜号校验未通过', 'Invalid container number', 'رقم حاوية غير صالح'))
    )
  }

  return warningText
}

function PortWarnings({ port, count }: { port: ReturnType<typeof portEvidence>; count: number }) {
  const { tr } = useSeaText()
  return (
    <>
      {' '}
      {port.source && port.inferred && (
        <Alert
          type="warning"
          showIcon
          title={tr(
            'AiPortCheck',
            '仅识别到卸货港，请核对是否为清关口岸后再勾选。',
            'Only the discharge port was found. Verify before selecting it for clearance.',
            'تم تحديد ميناء التفريغ فقط. تحقق قبل اختياره للتخليص.'
          )}
        />
      )}
      {count > 1 && (
        <Alert
          type="warning"
          showIcon
          title={tr(
            'AiPortMultiple',
            '口岸编码重复，请手动选择清关口岸',
            'Multiple matching codes. Select the customs port.',
            'رمز مكرر، اختر منفذ التخليص'
          )}
        />
      )}
    </>
  )
}
function BillNotices({
  task,
  port,
  count
}: {
  task: BillTask
  port: ReturnType<typeof portEvidence>
  count: number
}) {
  const { tr } = useSeaText()
  const raw = task.result?.Bill
  const warningText = useWarningText()
  return (
    <>
      <Alert
        showIcon
        type="info"
        title={tr(
          'AiBillSaveNote',
          '已有值默认保留。确认后将填入勾选项，并保存整单所有修改。',
          'Existing values are kept by default. Confirming applies the selected fields and saves all changes to this order.',
          'تُحفظ القيم الحالية افتراضياً. عند التأكيد تُملأ الحقول المحددة وتُحفظ جميع تغييرات الطلب.'
        )}
      />
      {!!task.validation?.Warnings?.length && (
        <Alert
          showIcon
          type="warning"
          title={tr(
            'AiWarnings',
            '请核对柜号及未能确认的合计',
            'Check container numbers and unverified totals',
            'تحقق من أرقام الحاويات والإجماليات'
          )}
          description={task.validation.Warnings.map(warningText).join(' · ')}
        />
      )}
      {raw?.OnBoardDate && (
        <Tag>
          {tr('OnBoard', '装船日期', 'On board', 'تاريخ الشحن')} · {raw.OnBoardDate}
        </Tag>
      )}
      {raw?.ExportReference && <Tag>Export Reference · {raw.ExportReference}</Tag>}
      <PortWarnings port={port} count={count} />
    </>
  )
}

function boxTotals(draft?: Draft) {
  return ['Packages', 'GrossWeight', 'Volume'].map((k) => {
    const values = draft?.box.map((b) => b[k])
    const sum =
      values?.length && values.every((v) => v != null && v !== '')
        ? Number(values.reduce<number>((n, v) => n + Number(v), 0).toFixed(6))
        : null
    return { k, sum, total: draft?.bill[k] }
  })
}

function BoxTotals({ draft }: { draft?: Draft }) {
  const { tr, label } = useSeaText()
  return (
    <div className={css.totals}>
      {tr('AfterFill', '填入后货柜合计', 'Totals after merge', 'المجموع بعد الدمج')}
      {boxTotals(draft).map(({ k, sum, total }) => (
        <Tag
          key={k}
          color={sum != null && total != null && Number(total) !== sum ? 'warning' : 'default'}
        >
          {label(k)} {sum ?? '—'}
        </Tag>
      ))}
    </div>
  )
}

function billWithoutBoxes(task: BillTask): BillTask {
  if (!task.result) return task
  const Bill: Row = { ...task.result.Bill }
  for (const key of task.validation?.Computed ?? []) delete Bill[key]
  for (const [key, values] of Object.entries(task.validation?.Conflicts ?? {}))
    Bill[key] = values.Reported
  return { ...task, result: { ...task.result, Bill, Containers: [] }, validation: undefined }
}

export default function BillReviewModal({
  task: original,
  file,
  draft,
  options,
  onCreated,
  onCarrierCreated,
  onPortCreated,
  close,
  apply
}: Props) {
  const { tr, ui, label } = useSeaText()
  const hasBoxes = orderDetails(options, draft.create.ServTypeId, draft.create).box
  // 只录商品时，忽略分柜识别和根据柜明细推算的合计，保留提单原始读数。
  const task = hasBoxes ? original : billWithoutBoxes(original)
  const [review, setReview] = useState(() => makeReview(task, draft, options))
  const [tab, setTab] = useState('bill')
  const [saving, setSaving] = useState(false)
  const name = String(review.bill.find((f) => f.field === 'ConsigneeName')?.value ?? '').trim()
  const found = byEnglishName(options.consignees, name)
  function link(field: string, row: Row) {
    if (field === 'CarrierId') onCarrierCreated(row)
    else if (field === 'CustomsPortId') onPortCreated(row)
    else onCreated(row)
    setTab('bill')
    setReview((prev) => ({
      ...prev,
      bill: prev.bill.map((f) =>
        f.field === field
          ? {
              ...f,
              value: Number(row.Id),
              checked: !f.original,
              raw: String(row.NameEn || row.Code)
            }
          : f
      )
    }))
  }
  const result = mergeReview(review, draft)
  const raw = task.result?.Bill
  const port = portEvidence(raw ?? {})
  const matches = portMatches(options.ports, port.code)
  const portField = review.bill.find((f) => f.field === 'CustomsPortId')
  const carrier = String(raw?.CarrierName ?? '').trim()
  const missingCarrier =
    carrier &&
    !review.bill.find((f) => f.field === 'CarrierId')?.value &&
    !carrierMatches(options.carriers, carrier).length
  const missingConsignee =
    name && !found.length && !review.bill.find((f) => f.field === 'ConsigneeId')?.value
  const active = review.boxes.filter((b) => b.selected)
  const invalid = [...review.bill, ...active.flatMap((b) => b.fields)].some(
    (c) => c.checked && !valid(c)
  )
  const disabled =
    saving || !result || invalid || (!result.fields.bill.length && !result.fields.containers.length)
  const mismatch = task.validation?.Conflicts
  function boxChange(index: number, partial: Partial<ReviewBox>) {
    setReview({
      ...review,
      bill: review.bill.map((f) =>
        task.validation?.Computed?.includes(f.field) &&
        (partial.selected !== undefined ||
          partial.number !== undefined ||
          partial.fields?.some(
            (next, j) => next.field === f.field && next !== review.boxes[index].fields[j]
          ))
          ? { ...f, checked: false }
          : f
      ),
      boxes: review.boxes.map((b, i) => (index === i ? { ...b, ...partial } : b))
    })
  }
  function renderField(item: Candidate, index: number, boxIndex?: number) {
    const { field, original, value, checked } = item
    const warning = partyWarning(field, value, draft)
    const hasOld = original != null && original !== ''
    const choices =
      field === 'CarrierId'
        ? options.carriers
        : field === 'ConsigneeId'
          ? options.consignees
          : field === 'CustomsPortId'
            ? options.ports
            : undefined
    const conflict = boxIndex == null ? mismatch?.[field] : undefined
    const old =
      choices?.map(option).find((x) => x.value === Number(original))?.label ?? String(original)
    function update(part: Partial<Candidate>) {
      const replace = (c: Candidate, i: number) => (index === i ? { ...c, ...part } : c)
      if (boxIndex == null) setReview({ ...review, bill: review.bill.map(replace) })
      else boxChange(boxIndex, { fields: review.boxes[boxIndex]?.fields.map(replace) ?? [] })
    }
    function edit(v: Value) {
      if (field === 'ConsigneeName') {
        const matched = byEnglishName(options.consignees, v)
        const id = matched.length === 1 ? Number(matched[0].Id) : null
        setReview({
          ...review,
          bill: review.bill.map((f) =>
            f.field === 'ConsigneeId'
              ? { ...f, value: id, raw: String(v ?? ''), checked: !!id && !f.original }
              : f.field === 'ConsigneeName'
                ? { ...f, value: v, checked: !!v }
                : f
          )
        })
        return
      }
      update({ value: v, checked: v !== null && v !== '' })
    }
    return (
      <div key={field} className={css.field}>
        <Checkbox checked={checked} onChange={(e) => update({ checked: e.target.checked })}>
          {label(field)}
        </Checkbox>
        <div>
          {choices ? (
            <Select
              aria-label={label(field)}
              disabled={saving}
              showSearch={{ optionFilterProp: 'label' }}
              allowClear
              value={value == null ? null : Number(value)}
              options={choices.map(option)}
              onChange={(id: number | undefined) => edit(id ?? null)}
              placeholder={item.raw || label(field)}
            />
          ) : ['Packages', 'GrossWeight', 'Volume'].includes(field) ? (
            <InputNumber
              aria-label={label(field)}
              min={0}
              precision={field === 'Packages' ? 0 : 4}
              value={value == null ? null : Number(value)}
              onChange={edit}
            />
          ) : (
            <Input
              aria-label={label(field)}
              maxLength={documentLimits[field]}
              status={checked && !valid(item) ? 'error' : warning ? 'warning' : undefined}
              disabled={saving && field === 'ConsigneeName'}
              type={field === 'ETA' ? 'date' : 'text'}
              value={String(value ?? '')}
              onChange={(e) => edit(e.target.value)}
            />
          )}
          {item.raw && <small>{item.raw}</small>}
          {warning && <small className={css.warn}>{warning}</small>}
          {hasOld && String(original) !== String(value) && (
            <small className={css.warn}>
              {tr('Existing', '原值', 'Current', 'القيمة الحالية')} · {old}
            </small>
          )}
          {conflict && (
            <small className={css.warn}>
              {tr('Reported', '提单读数', 'Reported', 'القيمة المقروءة')} {conflict.Reported} /{' '}
              {tr('Calculated', '货柜合计', 'Container sum', 'مجموع الحاويات')}{' '}
              {conflict.Calculated}
            </small>
          )}
        </div>
      </div>
    )
  }
  const tabs = [
    {
      key: 'bill',
      label: seaText('Bill'),
      children: (
        <>
          <BillNotices task={task} port={port} count={matches.length} />
          {review.bill.map((item, i) => renderField(item, i))}
          {!!name && found.length > 1 && (
            <Alert
              type="warning"
              showIcon
              title={tr(
                'AiChooseConsignee',
                '存在同名收件人，请按编码选择收货主体',
                'Several matches. Select the consignee by code.',
                'اختر المرسل إليه حسب الرمز لتكرار الاسم.'
              )}
            />
          )}
        </>
      )
    },
    {
      key: 'boxes',
      label: tr('AiContainers', '货柜信息', 'Containers', 'معلومات الحاويات'),
      children: (
        <>
          <strong>
            {seaText('Boxes')} · {active.length}/{review.boxes.length}
          </strong>
          {review.boxes.map((box, i) => {
            const old = draft.box.find((b) => numberKey(b.ContainerNo) === numberKey(box.number))
            return (
              <div className={css.box} key={i}>
                <div className={css.field}>
                  <Checkbox
                    checked={box.selected}
                    onChange={(e) => boxChange(i, { selected: e.target.checked })}
                  >
                    {label('ContainerNo')} {i + 1}
                  </Checkbox>
                  <Input
                    value={box.number}
                    aria-label={label('ContainerNo') + ' ' + (i + 1)}
                    onChange={(e) => {
                      const number = numberKey(e.target.value)
                      const target = draft.box.find((b) => numberKey(b.ContainerNo) === number)
                      boxChange(i, {
                        number,
                        fields: box.fields.map((f) => ({
                          ...f,
                          original: target?.[f.field] ?? null,
                          checked: !target && valid(f)
                        }))
                      })
                    }}
                  />
                </div>
                {box.warning && (
                  <Tag color="warning">
                    {tr('CheckNo', '请核对柜号', 'Check number', 'تحقق من الرقم')}
                  </Tag>
                )}
                {old && (
                  <Tag>
                    {tr(
                      'KeepId',
                      '合并到原货柜',
                      'Merge with existing container',
                      'دمج مع الحاوية الحالية'
                    )}
                  </Tag>
                )}
                {box.selected && box.fields.map((f, j) => renderField(f, j, i))}
              </div>
            )
          })}
          {!result && (
            <Alert
              type="error"
              title={tr(
                'DupNo',
                '柜号不能为空或重复',
                'Empty or duplicate container number',
                'رقم الحاوية مكرر أو فارغ'
              )}
            />
          )}
        </>
      )
    }
  ]
  const controls = { saving, setSaving }
  if (missingCarrier)
    tabs.push({
      key: 'carrier',
      label: label('CarrierId'),
      children: (
        <BillCarrier
          name={carrier}
          carriers={options.carriers}
          {...controls}
          saved={(row) => link('CarrierId', row)}
        />
      )
    })
  if (portField && !portField.value && !matches.length)
    tabs.push({
      key: 'port',
      label: label('CustomsPortId'),
      children: (
        <BillPort
          port={port}
          ports={options.ports}
          {...controls}
          saved={(row) => link('CustomsPortId', row)}
        />
      )
    })
  if (missingConsignee && raw)
    tabs.push({
      key: 'consignee',
      label: tr('AiConsigneeTab', '提单收件人', 'Consignee', 'المرسل إليه'),
      children: (
        <BillConsignee
          key={name}
          name={name}
          raw={raw}
          {...controls}
          saved={(row) => link('ConsigneeId', row)}
        />
      )
    })
  return (
    <Modal
      open
      className={css.billModal}
      width="min(1440px, 96vw)"
      centered
      title={tr('AiReview', '核对提单识别结果', 'Review bill of lading', 'مراجعة بوليصة الشحن')}
      okText={tr('AiFillSave', '确认填入并保存', 'Apply and save', 'تعبئة وحفظ')}
      cancelText={ui('Button.Cancel')}
      okButtonProps={{ disabled }}
      onCancel={() => {
        if (!saving) close()
      }}
      cancelButtonProps={{ disabled: saving }}
      onOk={() => {
        if (result && !disabled) apply(result.draft, result.fields)
      }}
    >
      <div className={css.grid}>
        <div className={css.preview}>
          <AttachmentContent
            id={task.formFileId}
            name={String(file.FileNameO || file.FileNameN || 'BL.pdf')}
          />
        </div>
        <section className={css.review}>
          <Tabs
            className={css.reviewTabs}
            activeKey={tab}
            onChange={setTab}
            items={tabs.filter((item) => hasBoxes || item.key !== 'boxes')}
          />
          {hasBoxes && <BoxTotals draft={result?.draft} />}
        </section>
      </div>
    </Modal>
  )
}
