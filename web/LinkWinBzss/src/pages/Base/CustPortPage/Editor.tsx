import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Form, Input, InputNumber, Select, Switch, message } from 'antd'
import ContinueAdding from '@shared/components/ContinueAdding'
import EditorDrawer from '@shared/components/EditorDrawer'
import MultiLangInput from '@shared/components/MultiLangInput'
import styles from '@shared/components/EditorDrawer.module.css'
import { useEditGuard } from '@shared/hooks/useEditGuard'
import useLanguage from '@shared/i18n/useLanguage'
import { ApiError } from '@/api'
import { saveCustPort } from '@/api/Base/CustPort'
import CountrySelect, { type useCountries } from '@/components/CountrySelect'
import type { CustPort, CustPortInput } from '@/types/Base/CustPort'

type Values = {
  num: number
  code: string
  names: Record<string, string | undefined>
  countryId: number
  portType: string
  sortIndex: number
  contact?: string
  phone?: string
  address?: string
  remark?: string
  isActived: boolean
}

function toInput(values: Values): CustPortInput {
  return {
    num: values.num,
    code: values.code.trim(),
    names: Object.fromEntries(
      Object.entries(values.names)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => [key, value?.trim() || null])
    ),
    countryId: values.countryId,
    portType: values.portType,
    sortIndex: values.sortIndex,
    contact: values.contact?.trim() || null,
    phone: values.phone?.trim() || null,
    address: values.address?.trim() || null,
    remark: values.remark?.trim() || null,
    isActived: values.isActived
  }
}

type Props = {
  row: CustPort | null
  countries: ReturnType<typeof useCountries>
  options: { label: string; value: string }[]
  defaultType: string
  onClose: () => void
  onSaved: () => void
}

export default function Editor({ row, countries, options, defaultType, onClose, onSaved }: Props) {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  const [form] = Form.useForm<Values>()
  const [again, setAgain] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const busy = useRef(false)
  const guard = useEditGuard(onClose, row)
  const navigate = useNavigate()

  async function handleSave(values: Values) {
    if (busy.current) return
    busy.current = true
    setSaving(true)
    setError('')
    try {
      await saveCustPort(row?.id, toInput(values))
      guard.clear()
      message.success(ui('Message.Saved'))
      onSaved()
      if (!row && again) form.resetFields()
      else onClose()
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) void navigate('/login', { replace: true })
      else if (e instanceof ApiError && e.matches('Country', '请选择有效的国家'))
        setError(text('CustPort.InvalidCountry'))
      else if (e instanceof ApiError && e.matches('PortType', '请选择有效的口岸类型'))
        setError(text('CustPort.InvalidType'))
      else if (
        e instanceof ApiError &&
        e.matches('PortCode', '口岸编码已存在，请刷新后选择已有口岸')
      )
        setError(text('CustPort.DuplicateCode'))
      else setError(e instanceof ApiError ? e.message : ui('Message.SaveRetry'))
    } finally {
      busy.current = false
      setSaving(false)
    }
  }
  const required = (name: string, select = false) => [
    { required: true, message: ui(select ? 'Form.SelectNamed' : 'Form.Enter', { name }) }
  ]
  const numberInput = (
    <InputNumber min={-2147483648} max={2147483647} precision={0} style={{ width: '100%' }} />
  )
  return (
    <EditorDrawer
      mobileDrawer
      formId="cust-port-editor"
      title={text(row ? 'CustPort.Edit' : 'CustPort.Create')}
      saving={saving}
      error={error}
      onCancel={guard.cancel}
      footerStart={!row && <ContinueAdding checked={again} onChange={setAgain} disabled={saving} />}
    >
      <Form
        id="cust-port-editor"
        form={form}
        layout="vertical"
        colon={false}
        disabled={saving}
        initialValues={row ?? { isActived: true, sortIndex: 0, portType: defaultType || undefined }}
        onValuesChange={guard.mark}
        onFinish={(values) => void handleSave(values)}
        scrollToFirstError={{ focus: true }}
      >
        <div className={styles.fields + ' ' + styles.stacked}>
          <Form.Item name="num" label={text('CustPort.num')} rules={required(text('CustPort.num'))}>
            {numberInput}
          </Form.Item>
          <Form.Item
            name="code"
            label={text('CustPort.code')}
            rules={[
              {
                required: true,
                whitespace: true,
                message: ui('Form.Enter', { name: text('CustPort.code') })
              }
            ]}
          >
            <Input maxLength={50} />
          </Form.Item>
          <MultiLangInput name="names" label={text('CustPort.names')} />
          <Form.Item
            name="countryId"
            label={text('CustPort.countryId')}
            rules={[
              ...required(text('CustPort.countryId'), true),
              {
                type: 'enum',
                enum: countries.options?.map((x) => x.value) ?? [],
                message: text('CustPort.InvalidCountry')
              }
            ]}
          >
            <CountrySelect countries={countries} />
          </Form.Item>
          <Form.Item
            name="portType"
            label={text('CustPort.portType')}
            rules={[
              ...required(text('CustPort.portType'), true),
              {
                type: 'enum',
                enum: options.map((x) => x.value),
                message: text('CustPort.InvalidType')
              }
            ]}
          >
            <Select options={options} placeholder={ui('Form.Select')} />
          </Form.Item>
          <Form.Item
            name="sortIndex"
            label={text('CustPort.sortIndex')}
            rules={required(text('CustPort.sortIndex'))}
          >
            {numberInput}
          </Form.Item>
          <Form.Item
            name="isActived"
            label={text('CustPort.isActived')}
            valuePropName="checked"
            className={styles.toggle}
          >
            <Switch />
          </Form.Item>
          <Form.Item name="contact" label={text('CustPort.contact')}>
            <Input maxLength={50} />
          </Form.Item>
          <Form.Item name="phone" label={text('CustPort.phone')}>
            <Input type="tel" maxLength={50} />
          </Form.Item>
          <Form.Item name="address" label={text('CustPort.address')}>
            <Input maxLength={100} />
          </Form.Item>
          <Form.Item name="remark" label={text('CustPort.remark')}>
            <Input.TextArea rows={3} maxLength={2000} />
          </Form.Item>
        </div>
      </Form>
    </EditorDrawer>
  )
}
