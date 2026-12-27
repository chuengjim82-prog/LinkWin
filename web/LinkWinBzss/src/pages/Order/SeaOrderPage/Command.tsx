import { attachmentName } from './model'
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
import { uploadFormFile } from '@/api/formFile'
import { seaOrderFileTarget } from './attachmentTarget'
import {
  actions,
  missingRequiredAttachments,
  newRequestId,
  boxActions,
  choices,
  consigneeFields,
  fields,
  isDelivery,
  labels,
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
  FeeItemId?: number
  ContainerId?: number
  AuditResult?: number
  AuditMemo?: string
  AttachmentId?: number
  FormFileId?: number
  Quantity?: number
  Price?: number
  UnitPrice?: number
}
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
          (box?.Statusi === 55 ? ' StorageOutTime*' : '')
        : fields[a] || ''
  const missing = a === 'passDocs' && d ? missingRequiredAttachments(d.files) : []
  const entries = spec.split(' ').filter(Boolean)
  const split = box?.Statusi === 0 && ['inspect', 'release', 'sign'].includes(a)
  const defaults: Record<string, unknown> = {
    OrderDate: dayjs(),
    Currency: d?.invoice?.Currency || 'SAR',
    Direction: 1,
    Quantity: 1,
    ClearanceMode: 1,
    ...box,
    ...row
  }
  if (a === 'file' || a === 'fee' || a === 'goods')
    defaults.ContainerId = row?.ContainerId ?? box?.Id ?? undefined
  const docs = (d?.documents ?? []).filter((x) => x.AttnType === doc)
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
        ? dayjs(String(defaults[k]))
        : field.endsWith('*') && !k.includes('Appointment')
          ? dayjs()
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
            .map(([value, label]) => ({ value, label }))}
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
          placeholder="请选择订单资料"
        />
      )
    if (a === 'file' && k === 'Remark') return <Input maxLength={255} />
    if (k === 'NeedReturn' || k === 'IsPaymentVoucher')
      return (
        <Select
          options={[
            { label: '是', value: 'true' },
            { label: '否', value: 'false' }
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
    if (k === 'OriginPortId' || k === 'DestPortId')
      return <InputNumber min={1} max={2147483647} precision={0} style={{ width: '100%' }} />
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
    return <Input allowClear maxLength={500} />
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
          label={tr('AuditResult', labels[k], 'Review decision', 'نتيجة المراجعة')}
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
            <Radio value={1}>{tr('PassFile', '通过', 'Approve', 'قبول')}</Radio>
            <Radio value={2} className={styles.returnChoice}>
              {tr('ReturnFile', '退回', 'Return', 'إرجاع')}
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
          label={tr('AuditMemo', labels[k], 'Review notes', 'ملاحظات المراجعة')}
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
        label={labels[k]}
        rules={[{ required: f.endsWith('*'), message: '请填写' + labels[k] }]}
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
  const [form] = Form.useForm()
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
    if (a === 'file' && !file) return message.warning('请选择文件')
    setBusy(true)
    try {
      if (a === 'file' && file && d) {
        const template = docs.find((x) => x.Id === values.AttachmentId)
        if (!template) return message.warning('请选择订单资料')
        if (['签收凭证', '还柜凭证'].includes(String(template.AttnType)) && !values.ContainerId)
          return message.warning('凭证必须选择货柜')
        if (template.AttnType === '报关单' && values.ContainerId)
          return message.warning('报关单属于整票，无需选择货柜')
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
              ? value.format(isDate(key) ? 'YYYY-MM-DD' : 'YYYY-MM-DDTHH:mm:ss')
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
          : actions[a] + '已保存'
      )
      saved(id)
    } catch (e) {
      message.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  function commandNotice() {
    return (
      <>
        {a === 'file' && !docs.length && (
          <Alert type="warning" title={'订单附件清单中没有' + doc} />
        )}
        {a === 'fee' && !o.fees.length && <Alert type="warning" title="请先配置费用项目" />}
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
          <Alert type="info" title="仅登记已在 Fasha 提交的申报，请先上传整票报关单。" />
        )}
        {a === 'passDocs' && (
          <Alert
            type="warning"
            title={
              missing.length
                ? '请补齐必需资料：' + missing.join('、')
                : '请核对本单资料后再通过审核。'
            }
          />
        )}
        {a === 'masar' && <p>暂按 MASAR 获取时间后 24 小时提醒。</p>}
        {['sign', 'return'].includes(a) && (
          <p>请先在该柜上传{a === 'sign' ? '签收' : '还柜'}凭证。</p>
        )}
        {a === 'portReturn' && (
          <Alert type="warning" title="请核对退港费用。确认后将异常终止此柜。" />
        )}
        {!entries.length && (
          <p>
            {ui('Button.ConfirmAction')}
            {actions[a]}？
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
          if (changed.AuditResult === 1) form.setFields([{ name: 'AuditMemo', errors: [] }])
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
          <Form.Item label="同一通知另含货柜（可多选，共用本次登记内容）">
            <Select
              mode="multiple"
              allowClear
              placeholder="默认仅操作当前柜"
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
                  v ? Promise.resolve() : Promise.reject(new Error('请核对完整清单'))
              }
            ]}
          >
            <Checkbox>
              已核对全部 {d?.boxes.length} 柜（{d?.boxes.map((x) => x.ContainerNo).join('、')}
              ），仅操作{' '}
              {[
                box?.ContainerNo,
                ...candidates
                  .filter((x) => additional.includes(Number(x.Id)))
                  .map((x) => x.ContainerNo)
              ].join('、')}
              ，其余柜转待处理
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
            {tr('AuditFile', actions[a], 'Review attachment', 'مراجعة المرفق')} ·{' '}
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
      onOk={submit}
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
