import { useRef, useState } from 'react'
import { Alert, Button, Form, Input, message } from 'antd'
import MultiLangInput from '@shared/components/MultiLangInput'
import { createShippingSupplier } from '@/api/Base/Supplier'
import CountrySelect, { useCountries } from '@/components/CountrySelect'
import type { Row } from './model'
import useSeaText from './useSeaText'
import css from './BillReviewModal.module.css'

type Props = {
  name: string
  carriers: Row[]
  saving: boolean
  setSaving: (saving: boolean) => void
  saved: (row: Row) => void
}
export default function BillCarrier({ name, carriers, saving, setSaving, saved }: Props) {
  const { tr, ui, langCode } = useSeaText()
  const [form] = Form.useForm<Parameters<typeof createShippingSupplier>[0]>()
  const countries = useCountries(true)
  const lock = useRef(false)
  const [error, setError] = useState('')
  const saveText = tr('AiSaveCarrier', '保存船公司', 'Save carrier', 'حفظ شركة الشحن')
  async function save() {
    if (lock.current || saving) return
    lock.current = true
    try {
      const values = await form.validateFields()
      const code = values.code.trim()
      if (carriers.some((r) => String(r.Code).trim().toUpperCase() === code.toUpperCase()))
        throw new Error(
          tr(
            'AiDuplicateCarrier',
            '该编码已存在，请在提单信息中选择船公司。',
            'Code already exists. Select the carrier in the bill tab.',
            'الرمز موجود، اختر الناقل في البوليصة.'
          )
        )
      setSaving(true)
      setError('')
      const names: Record<string, string> = { ...values.names, en: values.names.en?.trim() || name }
      const id = await createShippingSupplier({ ...values, code, names })
      if (!Number.isSafeInteger(id) || id <= 0) throw new Error(saveText)
      saved({
        Id: id,
        Code: code,
        NameCn: names.zh,
        NameEn: names.en,
        NameLc: names.ar,
        DisplayName: names[langCode] || names.zh || code
      })
      message.success(ui('Message.Saved'))
    } catch (e) {
      if (e instanceof Error) setError(e.message)
    } finally {
      lock.current = false
      setSaving(false)
    }
  }
  return (
    <section className={css.box} aria-label={saveText}>
      <Alert
        showIcon
        type="info"
        title={name}
        description={tr(
          'AiNewCarrier',
          '未匹配到船公司。保存后立即新增船公司供应商，取消核对不会撤销。',
          'No match. Saving creates a carrier even if you cancel the review.',
          'لم يتم العثور على الناقل. يبقى السجل بعد إلغاء المراجعة.'
        )}
      />
      <Form
        name="billCarrier"
        form={form}
        component={false}
        layout="vertical"
        disabled={saving}
        initialValues={{ names: { en: name } }}
      >
        <Form.Item
          name="code"
          label={tr('AiCarrierCode', '船公司编码', 'Carrier code', 'رمز الناقل')}
          rules={[{ required: true, whitespace: true, max: 50 }]}
        >
          <Input maxLength={50} />
        </Form.Item>
        <MultiLangInput
          name="names"
          maxLength={200}
          label={tr('AiCarrierName', '船公司名称', 'Carrier name', 'اسم الناقل')}
        />
        <Form.Item
          name="countryId"
          label={tr('AiCarrierCountry', '国家', 'Country', 'البلد')}
          rules={[{ required: true }]}
        >
          <CountrySelect countries={countries} />
        </Form.Item>
      </Form>
      {error && <Alert type="error" title={error} />}
      <Button
        type="primary"
        disabled={saving || !countries.options?.length}
        onClick={() => void save()}
      >
        {saveText}
      </Button>
    </section>
  )
}
