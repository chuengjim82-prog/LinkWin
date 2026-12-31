import { useEffect, useState, useRef } from 'react'
import { Alert, Button, Form, Input, Select, message } from 'antd'
import { listLocations, locationPath } from '@/api/Basc/Location'
import { createBillConsignee, type BillConsigneeInput } from '@/api/Base/Consignee'
import type { Row } from './model'
import useSeaText from './useSeaText'
import css from './BillReviewModal.module.css'

type Props = {
  name: string
  raw: Row
  saving: boolean
  setSaving: (saving: boolean) => void
  saved: (row: Row) => void
}

export default function BillConsignee({ name, raw, saving, setSaving, saved }: Props) {
  const { tr, ui, langCode } = useSeaText()
  const [countries, setCountries] = useState<{ label: string; value: number }[]>()
  const [error, setError] = useState('')
  const [attempt, retry] = useState(0)
  const lock = useRef(false)
  const [form] = Form.useForm<BillConsigneeInput>()
  useEffect(() => {
    let live = true
    listLocations('country', locationPath('country'))
      .then((rows) => {
        if (live)
          setCountries(
            rows.map((r) => ({
              value: r.id,
              label: r.names?.[langCode] || r.displayName || r.names?.zh || r.code2
            }))
          )
      })
      .catch(() => {
        if (live) setCountries([])
      })
    return () => {
      live = false
    }
  }, [langCode, attempt])
  const saveText = tr('AiSaveConsignee', '保存收件人', 'Save consignee', 'حفظ المرسل إليه')
  async function save() {
    if (lock.current) return
    lock.current = true
    try {
      const values = await form.validateFields()
      setSaving(true)
      setError('')
      const nameEn = name.trim().replace(/\s+/g, ' ')
      const id = await createBillConsignee({
        ...values,
        code: values.code.trim(),
        nameLc: values.nameLc.trim(),
        nameEn
      })
      if (!Number.isSafeInteger(id) || id <= 0) throw new Error(saveText)
      saved({ Id: id, NameEn: nameEn, Code: values.code.trim() })
      message.success(
        tr(
          'AiCustomerReady',
          '收件人档案已关联，请核对收货主体',
          'Consignee linked. Check the selection.',
          'تم ربط المرسل إليه. تحقق من الاختيار.'
        )
      )
    } catch (e) {
      if (e instanceof Error) setError(e.message)
    } finally {
      setSaving(false)
      lock.current = false
    }
  }
  return (
    <section className={`${css.box} ${css.consignee}`}>
      <Alert
        type="info"
        showIcon
        title={tr(
          'AiNewConsignee',
          '未匹配到收件人',
          'No consignee found',
          'لم يتم العثور على المرسل إليه'
        )}
        description={tr(
          'AiConsigneeNote',
          '英文名称取自上方收货人。保存后立即建档，取消核对不会撤销。',
          'The consignee name above is used as the English name. Saving creates a permanent record.',
          'سيتم حفظ الاسم أعلاه بالإنجليزية في السجل حتى عند إلغاء المراجعة.'
        )}
      />
      <strong>{name}</strong>
      <Form
        form={form}
        component={false}
        labelAlign="start"
        labelWrap
        disabled={saving}
        initialValues={{ address: raw.ConsigneeAddress ?? '', custVatNo: raw.VatNo ?? '' }}
      >
        <Form.Item
          name="code"
          label={tr('AiCode', '收件人编码', 'Consignee code', 'رمز المرسل إليه')}
          rules={[{ required: true, whitespace: true, max: 50 }]}
        >
          <Input maxLength={50} />
        </Form.Item>
        <Form.Item
          name="nameLc"
          label={tr('AiLocal', '本地名称', 'Local name', 'الاسم المحلي')}
          rules={[{ required: true, whitespace: true, max: 200 }]}
        >
          <Input maxLength={200} />
        </Form.Item>
        <Form.Item
          name="countryId"
          label={tr('AiCountry', '国家', 'Country', 'الدولة')}
          rules={[{ required: true }]}
        >
          <Select
            loading={!countries}
            options={countries}
            showSearch={{ optionFilterProp: 'label' }}
          />
        </Form.Item>
        {countries?.length === 0 && (
          <Button onClick={() => retry((n) => n + 1)}>{ui('Message.LoadRetry')}</Button>
        )}
        <Form.Item
          name="address"
          label={tr('AiAddress', '收件人地址', 'Consignee address', 'عنوان المرسل إليه')}
          rules={[{ max: 255 }]}
        >
          <Input.TextArea rows={2} showCount maxLength={255} />
        </Form.Item>
        <Form.Item
          name="custVatNo"
          label={tr('AiVat', 'VAT 登记号', 'VAT number', 'الرقم الضريبي')}
          rules={[{ max: 50 }]}
        >
          <Input maxLength={50} />
        </Form.Item>
      </Form>
      {error && <Alert type="error" title={error} />}
      <Button
        type="primary"
        loading={saving}
        disabled={!countries?.length || name.trim().length > 200}
        onClick={() => void save()}
      >
        {saveText}
      </Button>
    </section>
  )
}
