import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Form, Input, InputNumber, Select, Switch, message } from 'antd'
import ContinueAdding from '@shared/components/ContinueAdding'
import EditorDrawer from '@shared/components/EditorDrawer'
import MultiLangInput from '@shared/components/MultiLangInput'
import styles from '@shared/components/EditorDrawer.module.css'
import { useEditGuard } from '@shared/hooks/useEditGuard'
import useLanguage from '@shared/i18n/useLanguage'
import { ApiError } from '@/api'
import { saveDlvRoute } from '@/api/Base/DlvRoute'
import { useDeliveryOptions } from './useDeliveryOptions'
import { useLocationList } from '@/components/useLocationList'
import CountrySelect, { type useCountries } from '@/components/CountrySelect'
import type { DlvRoute, DlvRouteInput } from '@/types/Base/DlvRoute'

type Values = {
  code: string
  names: Record<string, string | undefined>
  countryId: number
  podPortId: number
  destCityId: number
  sortIndex: number
  remark?: string
  isActived: boolean
}

function toInput(values: Values): DlvRouteInput {
  return {
    code: values.code.trim(),
    names: Object.fromEntries(
      Object.entries(values.names)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => [key, value?.trim() || null])
    ),
    countryId: values.countryId,
    podPortId: values.podPortId,
    destCityId: values.destCityId,
    sortIndex: values.sortIndex,
    remark: values.remark?.trim() || null,
    isActived: values.isActived
  }
}

type Props = {
  row: DlvRoute | null
  countries: ReturnType<typeof useCountries>
  defaultCountry?: number
  onClose: () => void
  onSaved: () => void
}

export default function Editor({ row, countries, defaultCountry, onClose, onSaved }: Props) {
  const {
    ui,
    langCode,
    defaultCode,
    reference: { text }
  } = useLanguage()
  const [form] = Form.useForm<Values>()
  const countryId = Form.useWatch<number | undefined>('countryId', form)
  const ports = useDeliveryOptions({ kind: 'ports', id: countryId })
  const cities = useLocationList('city', !!countryId, countryId)
  const options = cities.rows
    ?.filter((city) => city.countryId === countryId)
    .map(({ id, names }) => ({
      value: id,
      label: names[langCode] || names[defaultCode] || names.zh,
      search: Object.values(names).join(' ')
    }))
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
      await saveDlvRoute(row?.id, toInput(values))
      guard.clear()
      message.success(ui('Message.Saved'))
      onSaved()
      if (!row && again) form.resetFields()
      else onClose()
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) void navigate('/login', { replace: true })
      else if (
        e instanceof ApiError &&
        e.matches('RouteLength', '路线编码超过 50 字节或含不支持的字符')
      )
        setError(text('DlvRoute.InvalidCode'))
      else if (e instanceof ApiError && e.matches('Country', '请选择有效的国家'))
        setError(text('DlvRoute.InvalidCountry'))
      else if (
        e instanceof ApiError &&
        e.matches('DischargePort', '请选择该国家下已启用的卸货港口')
      )
        setError(text('DlvRoute.InvalidPort'))
      else if (e instanceof ApiError && e.matches('Destination', '请选择该国家下的有效目的城市'))
        setError(text('DlvRoute.InvalidCity'))
      else if (e instanceof ApiError && e.matches('RouteCode', '路线编码已存在，请使用其他编码'))
        setError(text('DlvRoute.DuplicateCode'))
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
      formId="dlv-route-editor"
      title={text(row ? 'DlvRoute.Edit' : 'DlvRoute.Create')}
      saving={saving}
      error={error}
      onCancel={guard.cancel}
      footerStart={!row && <ContinueAdding checked={again} onChange={setAgain} disabled={saving} />}
    >
      <Form
        id="dlv-route-editor"
        form={form}
        layout="vertical"
        colon={false}
        disabled={saving}
        initialValues={row ?? { isActived: true, sortIndex: 0, countryId: defaultCountry }}
        onValuesChange={(changed) => {
          guard.mark()
          if ('countryId' in changed) {
            form.setFieldValue('podPortId', undefined)
            form.setFieldValue('destCityId', undefined)
          }
        }}
        onFinish={(values) => void handleSave(values)}
        scrollToFirstError={{ focus: true }}
      >
        <div className={styles.fields + ' ' + styles.stacked}>
          <Form.Item
            name="code"
            label={text('DlvRoute.code')}
            rules={[
              {
                required: true,
                whitespace: true,
                message: ui('Form.Enter', { name: text('DlvRoute.code') })
              }
            ]}
          >
            <Input maxLength={50} />
          </Form.Item>
          <MultiLangInput name="names" label={text('DlvRoute.names')} />
          <Form.Item
            name="countryId"
            label={text('DlvRoute.countryId')}
            rules={[
              ...required(text('DlvRoute.countryId'), true),
              {
                type: 'enum',
                enum: countries.options?.map((x) => x.value) ?? [],
                message: text('DlvRoute.InvalidCountry')
              }
            ]}
          >
            <CountrySelect countries={countries} />
          </Form.Item>
          <Form.Item
            name="podPortId"
            label={text('DlvRoute.podPortId')}
            extra={ports.options?.length === 0 ? text('DlvRoute.NoPorts') : undefined}
            rules={[
              ...required(text('DlvRoute.podPortId'), true),
              {
                type: 'enum',
                enum: ports.options?.map((x) => x.value) ?? [],
                message: text('DlvRoute.InvalidPort')
              }
            ]}
          >
            <Select
              key={countryId}
              options={ports.options}
              disabled={saving || !ports.options?.length}
              loading={!!countryId && !ports.options && !ports.error}
              placeholder={text(countryId ? 'DlvRoute.PortSearch' : 'Customer.ChooseCountry')}
              showSearch={{ optionFilterProp: 'search' }}
              labelRender={({ label }) =>
                label ??
                (row?.podPortNames[langCode] ||
                  row?.podPortNames[defaultCode] ||
                  row?.podPortCode ||
                  ui('Message.LoadingHint'))
              }
            />
          </Form.Item>
          {ports.error && (
            <div role="alert">
              {ui('Message.LoadFailed')}
              <Button type="link" onClick={ports.retry}>
                {ui('Button.TryAgain')}
              </Button>
            </div>
          )}
          <Form.Item
            name="destCityId"
            label={text('DlvRoute.destCityId')}
            rules={[
              ...required(text('DlvRoute.destCityId'), true),
              {
                type: 'enum',
                enum: options?.map((x) => x.value) ?? [],
                message: text('DlvRoute.InvalidCity')
              }
            ]}
          >
            <Select
              key={countryId}
              options={options}
              disabled={saving || !options}
              loading={!!countryId && !options && !cities.error}
              placeholder={text(countryId ? 'Customer.CitySearch' : 'Customer.ChooseCountry')}
              showSearch={{ optionFilterProp: 'search' }}
              notFoundContent={text(
                options?.length ? 'Customer.CityNoMatch' : 'Customer.CityEmpty'
              )}
              labelRender={({ label }) =>
                label ??
                (row?.destCityNames[langCode] ||
                  row?.destCityNames[defaultCode] ||
                  row?.destCityNames.zh ||
                  ui('Message.LoadingHint'))
              }
            />
          </Form.Item>
          {cities.error && (
            <div role="alert">
              {text('Customer.CityFailed', { error: cities.error })}
              <Button type="link" onClick={cities.retry}>
                {ui('Button.TryAgain')}
              </Button>
            </div>
          )}
          <Form.Item
            name="sortIndex"
            label={text('DlvRoute.sortIndex')}
            rules={required(text('DlvRoute.sortIndex'))}
          >
            {numberInput}
          </Form.Item>
          <Form.Item
            name="isActived"
            label={text('DlvRoute.isActived')}
            valuePropName="checked"
            className={styles.toggle}
          >
            <Switch />
          </Form.Item>
          <Form.Item name="remark" label={text('DlvRoute.remark')}>
            <Input.TextArea rows={3} maxLength={2000} />
          </Form.Item>
        </div>
      </Form>
    </EditorDrawer>
  )
}
