import dayjs, { type Dayjs } from 'dayjs'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { DatePicker, Form, Input, Select, InputNumber, Switch, message } from 'antd'
import ContinueAdding from '@shared/components/ContinueAdding'
import EditorDrawer from '@shared/components/EditorDrawer'
import styles from '@shared/components/EditorDrawer.module.css'
import { useEditGuard } from '@shared/hooks/useEditGuard'
import useLanguage from '@shared/i18n/useLanguage'
import { ApiError } from '@/api'
import { saveAccountFund } from '@/api/Bzss/AccountFund'
import { useFundText } from '@/i18n/fund'
import {
  choicesFor,
  statusLabels,
  type Choice,
  type AccountFund,
  type AccountFundInput
} from '@/types/Bzss/AccountFund'
type Props = {
  row: AccountFund | null
  choices: Choice[]
  defaultType?: number
  onClose: () => void
  onSaved: () => void
}
export default function Editor({ row, choices, defaultType, onClose, onSaved }: Props) {
  const { ui } = useLanguage()
  const text = useFundText()
  const [form] = Form.useForm<AccountFundInput>()
  const status = Form.useWatch<number>('statusi', form) ?? row?.statusi ?? 0
  const companies = choicesFor(choices, 'companyId')
  const [again, setAgain] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const busy = useRef(false)
  const guard = useEditGuard(onClose, row)
  const navigate = useNavigate()

  async function handleSave(values: AccountFundInput) {
    if (busy.current) return
    busy.current = true
    setSaving(true)
    setError('')
    try {
      await saveAccountFund(row, values)
      guard.clear()
      message.success(ui('Message.Saved'))
      onSaved()
      if (!row && again) form.resetFields()
      else onClose()
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) void navigate('/login', { replace: true })
      else setError(e instanceof ApiError ? e.message : ui('Message.SaveRetry'))
    } finally {
      busy.current = false
      setSaving(false)
    }
  }
  const required = (name: string, select = false) => [
    { required: true, message: ui(select ? 'Form.SelectNamed' : 'Form.Enter', { name }) }
  ]

  const select = (key: Parameters<typeof choicesFor>[1]) => (
    <Form.Item
      name={key}
      label={text(key === 'approveType' ? 'externalMode' : key)}
      rules={required(text(key === 'approveType' ? 'externalMode' : key), true)}
    >
      <Select showSearch={{ optionFilterProp: 'label' }} options={choicesFor(choices, key)} />
    </Form.Item>
  )
  const input = (key: 'accountName' | 'shortName' | 'accountBank' | 'accountNum', max: number) => (
    <Form.Item name={key} label={text(key)} rules={required(text(key))}>
      <Input maxLength={max} />
    </Form.Item>
  )
  return (
    <EditorDrawer
      mobileDrawer
      formId="account-fund-editor"
      title={text(row ? 'Edit' : 'Create')}
      saving={saving}
      error={error}
      onCancel={guard.cancel}
      footerStart={!row && <ContinueAdding checked={again} onChange={setAgain} disabled={saving} />}
    >
      <Form
        id="account-fund-editor"
        form={form}
        layout="vertical"
        colon={false}
        disabled={saving}
        initialValues={
          row ?? {
            accountType: defaultType,
            allowMinus: false,
            needApprove: false,
            statusi: 0,
            openAmount: '0.00'
          }
        }
        onValuesChange={() => guard.mark()}
        onKeyDown={(event) => {
          if (
            event.key === 'Enter' &&
            event.target instanceof HTMLInputElement &&
            event.target.id === 'openDate'
          )
            event.preventDefault()
        }}
        onFinish={(values) => void handleSave(values)}
        scrollToFirstError={{ focus: true }}
      >
        <div className={styles.fields}>
          <Form.Item name="statusi" label={text('statusi')} rules={required(text('statusi'), true)}>
            <Select options={statusLabels.map((label, value) => ({ value, label: text(label) }))} />
          </Form.Item>
          <Form.Item
            name="companyId"
            extra={!companies.length ? text('noCompany') : undefined}
            label={text('companyId')}
            rules={status === 0 ? [] : required(text('companyId'), true)}
          >
            <Select allowClear showSearch={{ optionFilterProp: 'label' }} options={companies} />
          </Form.Item>
          {input('shortName', 50)}
          {select('accountType')}
          {input('accountName', 250)}
          {input('accountNum', 50)}
          {input('accountBank', 250)}
          {select('countryId')}
          {select('currency')}
          <Form.Item
            name="openDate"
            label={text('openDate')}
            rules={status === 0 ? [] : required(text('openDate'), true)}
            getValueProps={(value?: string | null) => ({ value: value ? dayjs(value) : null })}
            normalize={(value: Dayjs | null) => value?.format('YYYY-MM-DD') ?? null}
          >
            <DatePicker format="YYYY-MM-DD" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="openAmount"
            label={text('openAmount')}
            rules={required(text('openAmount'))}
          >
            <InputNumber
              stringMode
              disabled={!!row || saving}
              precision={2}
              style={{ width: '100%' }}
            />
          </Form.Item>
          <Form.Item name="allowMinus" label={text('allowMinus')} valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="needApprove" label={text('externalApproval')} valuePropName="checked">
            <Switch />
          </Form.Item>
          {select('makerId')}
          {select('approveType')}
          {select('approverId')}
          {select('reconcilerId')}
        </div>
        <Form.Item name="remark" label={text('remark')}>
          <Input.TextArea maxLength={255} rows={2} />
        </Form.Item>
      </Form>
    </EditorDrawer>
  )
}
