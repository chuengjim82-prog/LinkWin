import { fieldLabel } from '@/i18n/seaFields'
import { seaText } from '@/i18n/seaText'
import { attachmentName } from './model'
import { FormBrokerAuthSelect } from './BrokerAuthSelect'
import AttachmentLink from './AttachmentLink'
import useSeaText from './useSeaText'
import useFilePicker from '@shared/useFilePicker'
import { useState } from 'react'
import {
  Alert,
  Button,
  Checkbox,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Radio,
  Select,
  message
} from 'antd'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import { formatInstant, wallToUtc } from '@shared/timeZone'
import { uploadFormFile } from '@/api/File/FormFile'
import { seaOrderFileTarget } from './attachmentTarget'
import {
  missingRequiredAttachments,
  newRequestId,
  boxActions,
  choices,
  consigneeFields,
  fields,
  isDelivery,
  option,
  post,
  source,
  type Detail,
  type Options,
  type Row
} from './model'
import styles from './index.module.css'

export type Edit = { action: string; row?: Row; box?: Row; doc?: string; file?: File }
type CommandFields = {
  ConsigneeId?: number
  BrokerAuthCode?: string
  CustomsPortId?: number
  FeeItemId?: number
  ContainerId?: number
  AuditResult?: number
  AuditMemo?: string
  AttachmentId?: number
  FormFileId?: number
  Quantity?: number
  Price?: number
  UnitPrice?: number
  ConsigneeName?: string
  Unit?: string
  Amount?: number
}
dayjs.extend(utc)
const isDate = (k: string) => k.endsWith('Date') || k === 'LastReturnDay'
const isTime = (k: string) => k.endsWith('At') || k.endsWith('Time') || k === 'ETD' || k === 'ETA'
function commandDefaults(edit: Edit, d?: Detail) {
  const { action: a, row, box, doc } = edit
  const candidates =
    d && ['inspect', 'release'].includes(a)
      ? d.boxes.filter((x) => x.Id !== box?.Id && boxActions(d, x).includes(a))
      : []
  const delivery = isDelivery(d)
  const spec =
    a === 'instruct'
      ? delivery
        ? 'InstructedAt* DeliveryAddress* ReceiverName ReceiverPhone LastReturnDay'
        : 'InstructedAt* PickupMode*'
      : a === 'dispatch'
        ? fields.changeTruck +
          ' DeliveryStartTime*' +
          (box?.Status2i === 55 ? ' StorageOutTime*' : '')
        : fields[a] || ''
  const missing = a === 'passDocs' && d ? missingRequiredAttachments(d.files, d.header) : []
  const entries = spec.split(' ').filter(Boolean)
  const split = box?.Status2i === 0 && ['inspect', 'release', 'sign'].includes(a)
  const defaults: Record<string, string | number | boolean | null | undefined | dayjs.Dayjs> = {
    OrderDate: dayjs().format('YYYY-MM-DD'),
    Currency: d?.invoice?.Currency || 'SAR',
    Direction: 1,
    Quantity: 1,
    ClearanceMode: 1,
    ...box,
    ...row
  }
  if (a === 'file' || a === 'fee' || a === 'goods')
    defaults.ContainerId = row?.ContainerId ?? box?.Id ?? undefined
  const docs = (d?.documents ?? []).filter(
    (x) =>
      x.AttnType === doc && (!x.ServStatusId || x.ServStatusId === (box ?? d?.header)?.Status2Id)
  )
  if (a === 'file' && docs.length === 1) defaults.AttachmentId = docs[0].Id
  if (typeof defaults.IsPaymentVoucher === 'boolean')
    defaults.IsPaymentVoucher = String(defaults.IsPaymentVoucher)
  if (a === 'dispatch') {
    for (const key of ['SupplierId', 'Plate', 'Driver', 'Phone'])
      defaults['Delivery' + key] = box?.['Pickup' + key]
  }
  for (const field of entries) {
    const k = field.replace('*', '')
    if (isDate(k) || isTime(k))
      defaults[k] = defaults[k]
        ? isTime(k)
          ? dayjs.utc(formatInstant(String(defaults[k])))
          : dayjs(String(defaults[k]).slice(0, 10))
        : field.endsWith('*') && !k.includes('Appointment')
          ? isTime(k)
            ? dayjs.utc(formatInstant(Date.now()))
            : dayjs()
          : undefined
  }
  return { candidates, delivery, missing, entries, split, defaults, docs }
}
function useCommandFields(
  a: string,
  o: Options,
  d: Detail | undefined,
  config: ReturnType<typeof commandDefaults>,
  returning: boolean
) {
  const { ui, tr } = useSeaText()
  const { docs, delivery } = config
  const returnDocs = a === 'returnDocs'
  function input(k: string) {
    if (k === 'BrokerAuthCode') return <FormBrokerAuthSelect />
    const rows = source(k, o, d)
    if (rows)
      return (
        <Select
          allowClear
          showSearch={{ optionFilterProp: 'label' }}
          placeholder={ui('Form.Select')}
          options={rows.map((r) => ({
            ...option(r),
            disabled:
              k === 'ServNameId' &&
              (!r.IsSale || !r.IsActived || !String(r.Parts).split(',').includes('HYCG'))
          }))}
        />
      )
    if (choices[k])
      return (
        <Select
          allowClear
          options={choices[k]
            .filter(([v]) => k !== 'ClearanceMode' || v !== 3 || delivery)
            .map(([value, label]) => ({ value, label: seaText(label) }))}
        />
      )
    if (k === 'AttachmentId')
      return (
        <Select
          showSearch={{ optionFilterProp: 'label' }}
          options={docs.map((item) => ({
            value: item.Id,
            label:
              attachmentName(item) +
              (docs.some((x) => x.Id !== item.Id && x.AttnType === item.AttnType)
                ? ' · #' + item.ServItemAttnId
                : '')
          }))}
          placeholder={seaText('SelectDocument')}
        />
      )
    if (a === 'file' && k === 'Remark') return <Input maxLength={255} />
    if (k === 'NeedReturn' || k === 'IsPaymentVoucher')
      return (
        <Select
          options={[
            { label: seaText('Yes'), value: 'true' },
            { label: seaText('No'), value: 'false' }
          ]}
        />
      )
    if (isTime(k) || isDate(k))
      return (
        <DatePicker
          showTime={isTime(k)}
          format={isTime(k) ? 'YYYY-MM-DD HH:mm' : 'YYYY-MM-DD'}
          style={{ width: '100%' }}
        />
      )
    if (
      k.endsWith('Id') ||
      [
        'Packages',
        'LineNo',
        'Quantity',
        'UnitPrice',
        'Price',
        'TaxRate',
        'Amount',
        'TtlAmount',
        'GrossWeight',
        'GWeight',
        'NWeight',
        'Measurement',
        'Volume'
      ].includes(k)
    )
      return <InputNumber min={0} style={{ width: '100%' }} />
    return (
      <Input allowClear maxLength={['OriginPortName', 'DestPortName'].includes(k) ? 100 : 500} />
    )
  }
  function renderField(f: string) {
    const k = f.replace('*', '')
    if (returnDocs && k === 'Reason')
      return (
        <Form.Item
          key={k}
          name={k}
          label={tr('ReturnDocsReason', '退回原因', 'Reason for return', 'سبب الإرجاع')}
          rules={[
            {
              required: true,
              whitespace: true,
              message: tr(
                'ReturnDocsRequired',
                '请填写退回原因',
                'Enter a reason for return',
                'أدخل سبب الإرجاع'
              )
            }
          ]}
        >
          <Input.TextArea
            rows={3}
            maxLength={500}
            placeholder={tr(
              'ReturnDocsHint',
              '请说明需补充或重新上传的资料',
              'Specify which documents to add or replace',
              'حدد المستندات المطلوب إضافتها أو استبدالها'
            )}
          />
        </Form.Item>
      )
    if (k === 'AuditResult')
      return (
        <Form.Item
          key={k}
          name={k}
          label={tr('AuditResult', fieldLabel(k), 'Review decision', 'نتيجة المراجعة')}
          rules={[
            {
              required: true,
              type: 'enum',
              enum: choices.AuditResult.map(([value]) => value),
              message: tr(
                'ChooseAuditResult',
                '请选择审核结果',
                'Select a decision',
                'اختر نتيجة المراجعة'
              )
            }
          ]}
        >
          <Radio.Group className={styles.auditChoices}>
            <Radio value={1}>{tr('PassFile', seaText('Approve'), 'Approve', 'قبول')}</Radio>
            <Radio value={2} className={styles.returnChoice}>
              {tr('ReturnFile', seaText('Reject'), 'Return', 'إرجاع')}
            </Radio>
          </Radio.Group>
        </Form.Item>
      )
    if (k === 'AuditMemo') {
      const reason = tr(
        'ReturnReason',
        '请填写退回原因',
        'Enter a reason for returning the file',
        'أدخل سبب إرجاع الملف'
      )
      return (
        <Form.Item
          key={k}
          name={k}
          label={tr('AuditMemo', fieldLabel(k), 'Review notes', 'ملاحظات المراجعة')}
          rules={returning ? [{ required: true, whitespace: true, message: reason }] : []}
        >
          <Input.TextArea
            rows={3}
            maxLength={255}
            placeholder={
              returning
                ? reason
                : tr(
                    'AuditMemoOptional',
                    '选填，可补充审核说明',
                    'Add a note (optional)',
                    'أضف ملاحظة (اختياري)'
                  )
            }
          />
        </Form.Item>
      )
    }
    return (
      <Form.Item
        key={k}
        name={k}
        label={fieldLabel(k)}
        rules={[{ required: f.endsWith('*'), message: seaText('Enter', { name: fieldLabel(k) }) }]}
      >
        {input(k)}
      </Form.Item>
    )
  }
  return renderField
}
export default function Command({
  edit,
  d,
  o,
  close,
  saved
}: {
  edit: Edit
  d?: Detail
  o: Options
  close: () => void
  saved: (id: number) => void
}) {
  const {
    ui,
    tr,
    actionLabel,
    reference: { text }
  } = useSeaText()
  const { action: a, row, box, doc } = edit
  const [form] = Form.useForm<CommandFields>()
  const isAudit = a === 'auditFile'
  const returnDocs = a === 'returnDocs'
  const auditResult: unknown = Form.useWatch('AuditResult', form)
  const returning = isAudit && auditResult === 2
  const [busy, setBusy] = useState(false)
  const [file, setFile] = useState(edit.file)
  const [requestId] = useState(newRequestId)
  const [uploaded, setUploaded] = useState<number>()
  const { pick, inputProps } = useFilePicker((next) => {
    setFile(next)
    setUploaded(undefined)
  })
  const [additional, setAdditional] = useState<number[]>([])
  const config = commandDefaults(edit, d)
  const { candidates, missing, entries, split, defaults, docs } = config
  const renderField = useCommandFields(a, o, d, config, returning)
  async function submit() {
    const values: CommandFields | null = await form.validateFields().catch(() => null)
    if (!values || busy) return
    if (isAudit) values.FormFileId = Number(row?.FormFileId)
    if (a === 'file' && !file) return message.warning(seaText('SelectFile'))
    setBusy(true)
    try {
      if (a === 'file' && file && d) {
        const template = docs.find((x) => x.Id === values.AttachmentId)
        if (!template) return message.warning(seaText('SelectDocument'))
        if (['签收凭证', '还柜凭证'].includes(String(template.AttnType)) && !values.ContainerId)
          return message.warning(seaText('SelectBox'))
        if (template.AttnType === '报关单' && values.ContainerId)
          return message.warning(seaText('DeclarationScope'))
        const id =
          uploaded ??
          (
            await uploadFormFile(
              file,
              await seaOrderFileTarget(Number(d.header.Id)),
              { useChunked: false, chunkSizeKb: 1024 },
              () => {}
            )
          ).id
        setUploaded(id)
        values.FormFileId = id
      }
      const target = ['file', 'fee', 'goods'].includes(a)
        ? d?.boxes.find((x) => x.Id === values.ContainerId)
        : box
      const id = await post<number>('command', {
        action: a,
        requestId,
        orderId: d?.header.Id ?? 0,
        rowVer: d?.header.RowVer,
        containerId: target?.Id,
        containerVersion: target?.RowVer,
        additionalTargets: candidates
          .filter((x) => additional.includes(Number(x.Id)))
          .map((x) => ({ containerId: x.Id, rowVer: x.RowVer })),
        itemId: row?.Id,
        values: Object.fromEntries(
          Object.entries(values).map(([key, value]) => [
            key,
            dayjs.isDayjs(value)
              ? isDate(key)
                ? value.format('YYYY-MM-DD')
                : wallToUtc(value.format('YYYY-MM-DDTHH:mm:ss'))
              : value
          ])
        )
      })
      message.success(
        returnDocs
          ? tr(
              'ReturnedToPending',
              '订单已退回待确认',
              'Order returned to pending confirmation',
              'أُعيد الطلب إلى انتظار التأكيد'
            )
          : seaText('CommandSaved', { action: actionLabel(a) })
      )
      saved(id)
    } catch (e) {
      message.error(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }
  function commandNotice() {
    return (
      <>
        {a === 'file' && !docs.length && (
          <Alert type="warning" title={seaText('MissingDocument', { name: doc ?? '' })} />
        )}
        {a === 'fee' && !o.fees.length && <Alert type="warning" title={seaText('SetupFees')} />}
        {returnDocs && (
          <Alert
            type="info"
            title={tr(
              'ReturnDocsInfo',
              '订单将退回「待确认」，保留已上传的文件和逐项审核结果。补齐资料后可重新提交审核。',
              'The order will return to pending confirmation. Uploaded files and individual reviews will be kept. You can resubmit after updating the documents.',
              'سيعود الطلب إلى حالة انتظار التأكيد مع الاحتفاظ بالملفات المرفوعة ونتائج مراجعتها. يمكن إعادة تقديمه بعد استكمال المستندات.'
            )}
          />
        )}
        {a === 'declare' && (
          <Alert
            type="info"
            title={
              d?.header.Status1i === 3
                ? tr(
                    'DeclareStageHint',
                    '请按当前阶段要求上传资料，仅登记已在 Fasha 提交的申报。',
                    'Upload the required documents for this stage. Only record declarations submitted in Fasha.',
                    'ارفع المستندات المطلوبة لهذه المرحلة وسجّل فقط البيانات المقدمة في Fasha.'
                  )
                : seaText('FashaHint')
            }
          />
        )}
        {a === 'passDocs' && (
          <Alert
            type="warning"
            title={
              missing.length
                ? seaText('CompleteDocs', { names: missing.join('、') })
                : seaText('CheckDocs')
            }
          />
        )}
        {a === 'masar' && <p>{seaText('MasarHint')}</p>}
        {['sign', 'return'].includes(a) && (
          <p>{seaText(a === 'sign' ? 'SignFirst' : 'ReturnFirst')}</p>
        )}
        {a === 'portReturn' && <Alert type="warning" title={seaText('ReturnWarning')} />}
        {!entries.length && (
          <p>
            {ui('Button.ConfirmAction')}
            {actionLabel(a)}？
          </p>
        )}
      </>
    )
  }
  const content = (
    <>
      {commandNotice()}
      <Form
        form={form}
        layout="vertical"
        initialValues={defaults}
        onValuesChange={(changed: CommandFields, all: CommandFields) => {
          // 改判时清除上次的说明，保留本次手动修改的内容。
          if (isAudit && changed.AuditResult && row?.IsAudit && all.AuditMemo === row.AuditMemo)
            form.setFieldValue('AuditMemo', '')
          if (changed.AuditResult === 1) form.setFields([{ name: 'AuditMemo', errors: [] }])
          if ('ConsigneeId' in changed || 'CustomsPortId' in changed)
            form.setFieldValue('BrokerAuthCode', undefined)
          if ('ConsigneeId' in changed)
            form.setFieldsValue(consigneeFields(o.consignees, changed.ConsigneeId))
          if (changed.FeeItemId)
            form.setFieldValue('Unit', o.fees.find((x) => x.Id === changed.FeeItemId)?.FeeUnitName)
          const price = all.Price ?? all.UnitPrice
          if (
            (changed.Quantity != null || changed.Price != null || changed.UnitPrice != null) &&
            all.Quantity != null &&
            price != null
          )
            form.setFieldValue('Amount', Number((all.Quantity * price).toFixed(4)))
        }}
      >
        <div className={isAudit || returnDocs ? styles.auditForm : styles.form}>
          {isAudit && row && <AttachmentLink row={row} showAction />}
          {entries.map(renderField)}
        </div>
        {a === 'file' && (
          <div>
            <input {...inputProps} disabled={busy} />
            <Button disabled={busy} onClick={() => pick()}>
              {text('File.Choose')}
            </Button>{' '}
            <bdi aria-live="polite" style={{ overflowWrap: 'anywhere' }}>
              {file?.name}
            </bdi>
          </div>
        )}
        {candidates.length > 0 && (
          <Form.Item label={seaText('MoreContainers')}>
            <Select
              mode="multiple"
              allowClear
              placeholder={seaText('CurrentOnly')}
              options={candidates.map(option)}
              value={additional}
              onChange={setAdditional}
            />
          </Form.Item>
        )}
        {split && (
          <Form.Item
            name="Manifest"
            valuePropName="checked"
            rules={[
              {
                validator: (_, v) =>
                  v ? Promise.resolve() : Promise.reject(new Error(seaText('VerifyList')))
              }
            ]}
          >
            <Checkbox>
              {seaText('CheckedBoxes', {
                count: d?.boxes.length ?? 0,
                all: d?.boxes.map((x) => x.ContainerNo).join('、') ?? '',
                selected: [
                  box?.ContainerNo,
                  ...candidates
                    .filter((x) => additional.includes(Number(x.Id)))
                    .map((x) => x.ContainerNo)
                ].join('、')
              })}
            </Checkbox>
          </Form.Item>
        )}
      </Form>
    </>
  )
  return (
    <Modal
      title={
        isAudit ? (
          <span className={styles.auditTitle}>
            {tr('AuditFile', actionLabel(a), 'Review attachment', 'مراجعة المرفق')} ·{' '}
            <bdi>{attachmentName(row)}</bdi>
          </span>
        ) : (
          actionLabel(a) + (box ? ' · ' + box.ContainerNo : '')
        )
      }
      okText={
        returnDocs
          ? tr('ConfirmReturnDocs', '确认退回', 'Confirm return', 'تأكيد الإرجاع')
          : isAudit
            ? tr('ConfirmFileAudit', '确认审核', 'Confirm review', 'تأكيد المراجعة')
            : undefined
      }
      open
      onCancel={close}
      onOk={() => void submit()}
      confirmLoading={busy}
      okButtonProps={{ disabled: missing.length > 0, danger: returning }}
      width={isAudit || returnDocs ? 480 : entries.length > 5 ? 800 : 540}
      mask={{ closable: false }}
      cancelButtonProps={{ disabled: busy }}
      closable={!busy}
    >
      {content}
    </Modal>
  )
}
