import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Form, Input, InputNumber, Switch, message } from 'antd'
import ContinueAdding from '@shared/components/ContinueAdding'
import EditorDrawer from '@shared/components/EditorDrawer'
import MultiLangInput from '@shared/components/MultiLangInput'
import styles from '@shared/components/EditorDrawer.module.css'
import { useEditGuard } from '@shared/hooks/useEditGuard'
import useLanguage from '@shared/i18n/useLanguage'
import { ApiError } from '@/api'
import { savePodPort } from '@/api/Base/PodPort'
import CityIdSelect from '@/components/CityIdSelect'
import CountrySelect, { type useCountries } from '@/components/CountrySelect'
import type { PodPort, PodPortInput } from '@/types/Base/PodPort'

type Values = {
  code: string
  names: Record<string, string | undefined>
  countryId: number
  cityId: number
  sortIndex: number
  contact?: string
  phone?: string
  address?: string
  remark?: string
  isActived: boolean
}

function toInput(values: Values): PodPortInput {
  return {
    code: values.code.trim(),
    names: Object.fromEntries(
      Object.entries(values.names)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => [key, value?.trim() || null])
    ),
    countryId: values.countryId,
    cityId: values.cityId,
    sortIndex: values.sortIndex,
    contact: values.contact?.trim() || null,
    phone: values.phone?.trim() || null,
    address: values.address?.trim() || null,
    remark: values.remark?.trim() || null,
    isActived: values.isActived
  }
}

type Props = {
  row: PodPort | null
  countries: ReturnType<typeof useCountries>
  defaultCountry?: number
  onClose: () => void
  onSaved: () => void
}

export default function Editor({ row, countries, defaultCountry, onClose, onSaved }: Props) {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  const [form] = Form.useForm<Values>()
  const countryId = Form.useWatch<number | undefined>('countryId', form)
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
      await savePodPort(row?.id, toInput(values))
      guard.clear()
      message.success(ui('Message.Saved'))
      onSaved()
      if (!row && again) form.resetFields()
      else onClose()
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) void navigate('/login', { replace: true })
      else if (e instanceof ApiError && e.message === '港口中文名称超过 250 字节或含不支持的字符')
        setError(text('PodPort.InvalidName'))
      else if (
        e instanceof ApiError &&
        e.matches('PortLength', '港口编码超过 50 字节或含不支持的字符')
      )
        setError(text('PodPort.InvalidCode'))
      else if (
        e instanceof ApiError &&
        e.matches('PhoneLength', '联系电话超过 50 字节或含不支持的字符')
      )
        setError(text('PodPort.InvalidPhone'))
      else if (
        e instanceof ApiError &&
        e.matches('DischargeInUse', '该卸货港口已被派送路线引用，不能删除、停用或更换国家')
      )
        setError(text('DlvRoute.PortInUse'))
      else if (e instanceof ApiError && e.matches('Country', '请选择有效的国家'))
        setError(text('PodPort.InvalidCountry'))
      else if (e instanceof ApiError && e.matches('CountryCity', '请选择该国家下的有效城市'))
        setError(text('PodPort.InvalidCity'))
      else if (
        e instanceof ApiError &&
        e.matches('DischargeCode', '港口编码已存在，请刷新后选择已有港口')
      )
        setError(text('PodPort.DuplicateCode'))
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
      formId="pod-port-editor"
      title={text(row ? 'PodPort.Edit' : 'PodPort.Create')}
      saving={saving}
      error={error}
      onCancel={guard.cancel}
      footerStart={!row && <ContinueAdding checked={again} onChange={setAgain} disabled={saving} />}
    >
      <Form
        id="pod-port-editor"
        form={form}
        layout="vertical"
        colon={false}
        disabled={saving}
        initialValues={row ?? { isActived: true, sortIndex: 0, countryId: defaultCountry }}
        onValuesChange={(changed) => {
          guard.mark()
          if ('countryId' in changed) form.setFieldValue('cityId', undefined)
        }}
        onFinish={(values) => void handleSave(values)}
        scrollToFirstError={{ focus: true }}
      >
        <div className={styles.fields + ' ' + styles.stacked}>
          <Form.Item
            name="code"
            label={text('PodPort.code')}
            rules={[
              {
                required: true,
                whitespace: true,
                message: ui('Form.Enter', { name: text('PodPort.code') })
              }
            ]}
          >
            <Input maxLength={50} />
          </Form.Item>
          <MultiLangInput name="names" label={text('PodPort.names')} />
          <Form.Item
            name="countryId"
            label={text('PodPort.countryId')}
            rules={[
              ...required(text('PodPort.countryId'), true),
              {
                type: 'enum',
                enum: countries.options?.map((x) => x.value) ?? [],
                message: text('PodPort.InvalidCountry')
              }
            ]}
          >
            <CountrySelect countries={countries} />
          </Form.Item>
          <Form.Item
            name="cityId"
            label={text('PodPort.cityId')}
            rules={required(text('PodPort.cityId'), true)}
          >
            <CityIdSelect
              key={countryId}
              countryId={countryId}
              disabled={saving}
              initialCity={
                row && row.countryId === countryId
                  ? { id: row.cityId, names: row.cityNames }
                  : undefined
              }
            />
          </Form.Item>
          <Form.Item
            name="sortIndex"
            label={text('PodPort.sortIndex')}
            rules={required(text('PodPort.sortIndex'))}
          >
            {numberInput}
          </Form.Item>
          <Form.Item
            name="isActived"
            label={text('PodPort.isActived')}
            valuePropName="checked"
            className={styles.toggle}
          >
            <Switch />
          </Form.Item>
          <Form.Item name="contact" label={text('PodPort.contact')}>
            <Input maxLength={50} />
          </Form.Item>
          <Form.Item name="phone" label={text('PodPort.phone')}>
            <Input type="tel" maxLength={50} />
          </Form.Item>
          <Form.Item name="address" label={text('PodPort.address')}>
            <Input maxLength={100} />
          </Form.Item>
          <Form.Item name="remark" label={text('PodPort.remark')}>
            <Input.TextArea rows={3} maxLength={2000} />
          </Form.Item>
        </div>
      </Form>
    </EditorDrawer>
  )
}
