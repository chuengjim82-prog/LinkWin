import { useState } from 'react'
import { Button, Form, Input, InputNumber, Modal, Select, Space, message } from 'antd'
import { UploadOutlined } from '@ant-design/icons'
import useFilePicker from '@shared/useFilePicker'
import CurrencyInput from '@/components/Quote/CurrencyInput'
import { uploadFormFile } from '@/api/File/FormFile'
import { seaOrderFileTarget } from './attachmentTarget'
import { newRequestId, option, post, type Detail, type Options } from './model'
import type { Edit } from './Command'
import useSeaText from './useSeaText'
import css from './OrderCosts.module.css'

type Values = {
  PayFeeType: number
  FeeItemId: number
  SupplierId: number
  ContainerId?: number
  Currency: string
  Amount: number
  PayMethod?: string
  SadadNo?: string
  Remark?: string
}

export default function PaymentApply({
  edit,
  d,
  o,
  close,
  saved
}: {
  edit: Edit
  d: Detail
  o: Options
  close: () => void
  saved: (id: number) => void
}) {
  const { row, box, payTypes } = edit
  const { tr, label, actionLabel, ui } = useSeaText()
  const [form] = Form.useForm<Values>()
  const [busy, setBusy] = useState(false)
  const [requestId] = useState(newRequestId)
  const [invoice, setInvoice] = useState<{ id?: number; file?: File; name: string } | undefined>(
    row?.InvoiceFileId
      ? { id: Number(row.InvoiceFileId), name: String(row.InvoiceFileName) }
      : undefined
  )
  const { pick, inputProps } = useFilePicker(
    (file) => setInvoice({ file, name: file.name }),
    '.pdf,.jpg,.jpeg,.png,.webp'
  )
  const feeId = Form.useWatch('FeeItemId', form)
  const method = Form.useWatch('PayMethod', form)
  const customer = Form.useWatch('PayFeeType', form) === 2
  const category = row?.SuppType || o.fees.find((x) => x.Id === feeId)?.SuppType
  const suppliers = o.suppliers.filter(
    (x) => category && String(x.SuppType).split(',').includes(String(category))
  )
  const fees = o.fees.filter((x) => x.SuppType).map(option)
  if (row && !fees.some((x) => x.value === row.FeeItemId))
    fees.push({ value: Number(row.FeeItemId), label: String(row.FeeName || row.FeeItemId) })
  const required = [
    { required: true, message: tr('PaymentRequired', '请填写此项', 'Required', 'مطلوب') }
  ]
  const action = customer ? 'feeCustomer' : 'feeApply'
  async function submit(values: Values) {
    if (busy) return
    setBusy(true)
    try {
      const target = row ? box : d.boxes.find((x) => x.Id === values.ContainerId)
      if (values.ContainerId && !target)
        throw new Error(
          tr('InvalidBox', '请重新选择货柜', 'Select the container again', 'أعد اختيار الحاوية')
        )
      let fileId = invoice?.id
      if (!customer && invoice?.file) {
        const file = await uploadFormFile(
          invoice.file,
          await seaOrderFileTarget(Number(d.header.Id)),
          { useChunked: false, chunkSizeKb: 1024 },
          () => {}
        )
        fileId = file.id
        setInvoice({ id: fileId, name: invoice.name })
      }
      const id = await post<number>('command', {
        action,
        requestId,
        orderId: d.header.Id,
        rowVer: d.header.RowVer,
        containerId: target?.Id,
        containerVersion: target?.RowVer,
        itemId: row?.Id,
        values: { ...values, InvoiceFileId: customer ? undefined : fileId }
      })
      message.success(tr('PaymentSaved', '费用已提交', 'Fee submitted', 'تم إرسال الرسوم'))
      saved(id)
    } catch (e) {
      message.error(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal
      open
      centered
      width={1080}
      footer={null}
      closable={false}
      mask={{ closable: false }}
      onCancel={() => {
        if (!busy) close()
      }}
      title={
        <div className={css.heading}>
          <strong>
            {actionLabel(action)} · <bdi>{d.bill?.WaybillNo || d.header.OrderNo}</bdi>
          </strong>
          <Space>
            <Button type="primary" loading={busy} onClick={() => form.submit()}>
              {customer ? actionLabel(action) : tr('PaymentSubmit', '提交', 'Submit', 'إرسال')}
            </Button>
            <Button disabled={busy} onClick={close}>
              {tr('PaymentClose', '关闭', 'Close', 'إغلاق')}
            </Button>
          </Space>
        </div>
      }
    >
      <Form
        form={form}
        layout="vertical"
        disabled={busy}
        className={css.payment}
        initialValues={{
          PayFeeType: row?.PayFeeType ?? 1,
          FeeItemId: row?.FeeItemId,
          SupplierId: row?.SupplierId || undefined,
          ContainerId: box?.Id,
          Amount: row?.Amount || undefined,
          Currency: row?.Currency || d.invoice?.Currency || 'SAR',
          PayMethod: row?.PayMethod,
          SadadNo: row?.SadadNo,
          Remark: row?.Remark
        }}
        onFinish={(values) => void submit(values)}
        onValuesChange={(changes) => {
          if ('FeeItemId' in changes) form.setFieldValue('SupplierId', undefined)
        }}
      >
        <Form.Item
          name="PayFeeType"
          label={tr('PaymentType', '付款类型', 'Payment type', 'نوع الدفع')}
          rules={required}
        >
          <Select disabled={!!row || busy} options={payTypes} />
        </Form.Item>
        <Form.Item
          name="FeeItemId"
          label={tr('PaymentFee', '费用名称', 'Fee name', 'اسم الرسم')}
          rules={required}
        >
          <Select
            disabled={!!row || busy}
            showSearch={{ optionFilterProp: 'label' }}
            options={fees}
            placeholder={ui('Form.Select')}
          />
        </Form.Item>
        <Form.Item name="SupplierId" label={label('SupplierId')} rules={required}>
          <Select
            disabled={!category || busy}
            showSearch={{ optionFilterProp: 'label' }}
            options={suppliers.map(option)}
            placeholder={ui('Form.Select')}
          />
        </Form.Item>
        <Form.Item
          name="Amount"
          label={tr('PaymentAmount', '付款金额', 'Payment amount', 'مبلغ الدفع')}
          rules={required}
        >
          <InputNumber style={{ width: '100%' }} min={0.01} precision={2} placeholder="0.00" />
        </Form.Item>
        <Form.Item
          name="Currency"
          label={tr('PaymentCurrency', '申请币种', 'Currency', 'العملة')}
          rules={[...required, { pattern: /^[A-Za-z]{3}$/ }]}
        >
          <CurrencyInput disabled={busy} />
        </Form.Item>
        {!customer && (
          <Form.Item label={tr('PaymentInvoice', '付款发票', 'Payment invoice', 'فاتورة الدفع')}>
            <input {...inputProps} />
            <Space wrap>
              <Button onClick={() => pick()} icon={<UploadOutlined />}>
                {tr('PickInvoice', '选择文件', 'Choose file', 'اختيار ملف')}
              </Button>
              {invoice && (
                <>
                  <span>{invoice.name}</span>
                  <Button type="link" onClick={() => setInvoice(undefined)}>
                    {tr('RemoveInvoice', '移除', 'Remove', 'إزالة')}
                  </Button>
                </>
              )}
            </Space>
          </Form.Item>
        )}
        {!customer && (
          <Form.Item
            name="PayMethod"
            label={tr('PayMethod', '付款方式', 'Payment method', 'طريقة الدفع')}
            rules={required}
            preserve={false}
          >
            <Select
              placeholder={ui('Form.Select')}
              options={['SADAD-ESAL', 'SADAD-ONETIME', 'Cash', 'Transfer'].map((value) => ({
                value,
                label: value
              }))}
            />
          </Form.Item>
        )}
        {!customer && method?.startsWith('SADAD-') && (
          <Form.Item
            name="SadadNo"
            label={tr('SadadNo', 'SADAD 编号', 'SADAD number', 'رقم سداد')}
            preserve={false}
            rules={[
              ...required,
              {
                pattern: /^[a-zA-Z0-9-]{1,64}$/,
                message: tr(
                  'SadadFormat',
                  '请输入字母、数字或连字符',
                  'Use letters, numbers or hyphens',
                  'أدخل حروفًا أو أرقامًا أو شرطات'
                )
              }
            ]}
          >
            <Input maxLength={64} />
          </Form.Item>
        )}
        <Form.Item name="ContainerId" label={tr('PaymentBox', '关联货柜', 'Container', 'الحاوية')}>
          <Select
            allowClear
            disabled={!!row || busy}
            options={d.boxes.map(option)}
            placeholder={tr('PaymentBill', '按提单', 'Bill of lading', 'بوليصة الشحن')}
          />
        </Form.Item>
        <Form.Item name="Remark" label={label('Remark')} className={css.full}>
          <Input.TextArea rows={2} maxLength={255} />
        </Form.Item>
      </Form>
    </Modal>
  )
}
