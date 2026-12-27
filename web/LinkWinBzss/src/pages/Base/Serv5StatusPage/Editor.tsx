import { useStatusLanguage } from './options'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Form, Input, InputNumber, Select, Switch, AutoComplete, message } from 'antd'
import EditorDrawer from '@shared/components/EditorDrawer'
import styles from '@shared/components/EditorDrawer.module.css'
import ContinueAdding from '@shared/components/ContinueAdding'
import FormSection from '@shared/components/FormSection'
import MultiLangInput from '@shared/components/MultiLangInput'
import { ApiError } from '@/api'
import { saveStatus } from '@/api/Base/Serv5Status'
import type { StatusInput, OrderStatus, StatusOptions, StatusScope } from '@/types/Base/Serv5Status'

type Values = Omit<StatusInput, 'servKindId' | 'servTypeId' | 'disColor' | 'remark'> & {
  servKindId?: number
  servTypeId?: number
  disColor?: string
  remark?: string
}
const colors = ['default', 'blue', 'green', 'cyan', 'orange', 'gold', 'purple', 'red'].map(
  (value) => ({ value })
)

function toInput(values: Values): StatusInput {
  return {
    ...values,
    statuss: values.statuss.trim(),
    servKindId: values.servKindId ?? 0,
    servTypeId: values.servTypeId ?? 0,
    servItemId: values.statusLevel === 2 && values.servKindId ? values.servItemId || 0 : 0,
    parentId: values.statusLevel === 2 ? values.parentId : 0,
    nxStatusiY: values.isFinished ? 0 : values.nxStatusiY || 0,
    nxStatusiN: values.isFinished ? 0 : values.nxStatusiN || 0,
    disColor: values.disColor?.trim() || 'default',
    remark: values.remark?.trim() || null
  }
}

type Props = {
  kindId?: number
  itemId?: number
  level: number
  row: OrderStatus | null
  options: StatusOptions
  onClose: () => void
  onSaved: () => void
}
export default function Editor({
  row,
  kindId,
  itemId,
  level: filterLevel,
  options,
  onClose,
  onSaved
}: Props) {
  const { ui, text, levels, objects, name } = useStatusLanguage()
  function option(row: StatusScope) {
    return {
      value: row.id,
      label: name(row.names, row.displayName || row.code),
      disabled: !row.isActived
    }
  }
  const [form] = Form.useForm<Values>()
  const required = (label: string, select = false) => [
    { required: true, message: ui(select ? 'Form.SelectNamed' : 'Form.Enter', { name: label }) }
  ]
  const kind = Form.useWatch('servKindId', form)
  const level = Form.useWatch('statusLevel', form)
  const subtype = Form.useWatch('servTypeId', form)
  const finished = Form.useWatch('isFinished', form)
  const scope = options.statuses.filter(
    (s) =>
      s.id !== row?.id &&
      (s.servKindId || 0) === (kind || 0) &&
      (!s.servTypeId || s.servTypeId === subtype)
  )
  const choices = (targetLevel: number) =>
    scope
      .filter((s) => s.statusLevel === targetLevel)
      .sort((a, b) => Number(!!b.servTypeId) - Number(!!a.servTypeId))
      .map((s) => ({
        label: s.statusi + ' · ' + name(s.names, s.displayName || s.statuss),
        value: s.statusi,
        id: s.id,
        disabled: !s.isActived
      }))
  const peers = choices(level).filter(
    (s, i, all) => all.findIndex((x) => x.value === s.value) === i
  )
  function resetLinks() {
    form.setFieldsValue({ parentId: undefined, nxStatusiY: undefined, nxStatusiN: undefined })
  }
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [again, setAgain] = useState(false)
  const busy = useRef(false)
  const navigate = useNavigate()
  async function handleSave(values: Values) {
    if (busy.current) return
    busy.current = true
    setSaving(true)
    setError('')
    try {
      await saveStatus(row?.id, toInput(values))
      message.success(ui('Message.Saved'))
      onSaved()
      if (!row && again) form.resetFields()
      else onClose()
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) void navigate('/login', { replace: true })
      else setError(e instanceof Error ? e.message : ui('Message.SaveRetry'))
    } finally {
      busy.current = false
      setSaving(false)
    }
  }
  return (
    <EditorDrawer
      formId="status-editor"
      title={row ? text('OrderStatus.Edit') : text('OrderStatus.Create')}
      saving={saving}
      error={error}
      onCancel={onClose}
      footerStart={!row && <ContinueAdding checked={again} onChange={setAgain} disabled={saving} />}
    >
      <Form
        form={form}
        id="status-editor"
        colon={false}
        layout="vertical"
        disabled={saving}
        initialValues={
          row
            ? {
                ...row,
                servKindId: row.servKindId || undefined,
                servTypeId: row.servTypeId || undefined,
                servItemId: row.servItemId || 0,
                nxStatusiY: row.nxStatusiY || undefined,
                nxStatusiN: row.nxStatusiN || undefined
              }
            : {
                servKindId: kindId,
                servItemId: itemId ?? 0,
                canCancel: false,
                statusLevel: itemId ? 2 : filterLevel || 1,
                objectType: 1,
                isVisibled: true,
                isFinished: false,
                isActived: true,
                sortIndex: 0,
                disColor: 'default'
              }
        }
        onFinish={(values) => void handleSave(values)}
        scrollToFirstError={{ focus: true }}
      >
        <div className={styles.fields}>
          <Form.Item
            name="statusLevel"
            label={text('OrderStatus.Level')}
            rules={required(text('OrderStatus.Level'), true)}
          >
            <Select
              options={levels}
              onChange={() => {
                resetLinks()
                form.setFieldValue('servItemId', 0)
              }}
            />
          </Form.Item>
          <Form.Item
            name="objectType"
            label={text('OrderStatus.Object')}
            rules={required(text('OrderStatus.Object'), true)}
          >
            <Select options={objects} />
          </Form.Item>
          <Form.Item name="servKindId" label={text('OrderStatus.Kind')}>
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder={text('OrderStatus.AllKinds')}
              options={options.kinds.map(option)}
              onChange={() => {
                resetLinks()
                form.setFieldValue('servTypeId', undefined)
                form.setFieldValue('servItemId', 0)
              }}
            />
          </Form.Item>
          <Form.Item name="servTypeId" label={text('OrderStatus.Type')}>
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder={kind ? text('OrderStatus.AllTypes') : text('OrderStatus.ChooseKind')}
              disabled={!kind || saving}
              onChange={resetLinks}
              options={options.types.filter((t) => t.servKindId === kind).map(option)}
            />
          </Form.Item>
          {level === 2 && (
            <Form.Item name="servItemId" label={text('OrderStatus.Service')}>
              <Select
                disabled={!kind || saving}
                showSearch={{ optionFilterProp: 'label' }}
                options={[
                  { value: 0, label: text('OrderStatus.General') },
                  ...options.items.filter((item) => item.servKindId === kind).map(option)
                ]}
              />
            </Form.Item>
          )}
          <Form.Item
            name="statusi"
            label={text('OrderStatus.Value')}
            rules={[
              ...required(text('OrderStatus.Value')),
              { type: 'integer', min: 1, max: 2147483647, message: text('OrderStatus.EnterValue') }
            ]}
          >
            <InputNumber
              min={1}
              max={2147483647}
              precision={0}
              placeholder={text('OrderStatus.Positive')}
            />
          </Form.Item>
          <Form.Item
            name="statuss"
            label={text('OrderStatus.Code')}
            rules={[
              {
                required: true,
                pattern: /^[A-Za-z0-9_.-]+$/,
                message: text('OrderStatus.CodeRule')
              }
            ]}
          >
            <Input dir="ltr" maxLength={50} placeholder={text('OrderStatus.Example')} />
          </Form.Item>
          {level === 2 && (
            <Form.Item
              name="parentId"
              label={text('OrderStatus.Parent')}
              rules={required(text('OrderStatus.Parent'), true)}
            >
              <Select options={choices(1).map((s) => ({ ...s, value: s.id }))} />
            </Form.Item>
          )}
          <Form.Item name="nxStatusiY" label={text('OrderStatus.NextY')}>
            <Select
              disabled={finished}
              allowClear
              placeholder={text('OrderStatus.NoTransition')}
              options={peers}
            />
          </Form.Item>
          <Form.Item name="nxStatusiN" label={text('OrderStatus.NextN')}>
            <Select
              disabled={finished}
              allowClear
              placeholder={text('OrderStatus.NoTransition')}
              options={peers}
            />
          </Form.Item>
          <Form.Item name="canCancel" label={text('OrderStatus.CanCancel')} valuePropName="checked">
            <Switch />
          </Form.Item>
          <MultiLangInput name="names" label={text('OrderStatus.NameInput')} />
        </div>
        <FormSection
          expandText={text('OrderStatus.Expand')}
          collapseText={text('OrderStatus.Collapse')}
          title={text('OrderStatus.Appearance')}
          defaultOpen
        >
          <div className={styles.fields}>
            <Form.Item name="disColor" label={text('OrderStatus.Color')}>
              <AutoComplete
                options={colors}
                placeholder={text('OrderStatus.ChooseColor')}
                maxLength={50}
                allowClear
              />
            </Form.Item>
            <Form.Item
              name="sortIndex"
              label={text('OrderStatus.Sort')}
              rules={required(text('OrderStatus.Sort'))}
            >
              <InputNumber min={0} max={255} precision={0} />
            </Form.Item>
            <Form.Item
              name="isVisibled"
              label={text('OrderStatus.Visible')}
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>
            <Form.Item
              name="isFinished"
              label={text('OrderStatus.Finished')}
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>
            <Form.Item name="isActived" label={ui('Button.Enable')} valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item name="remark" label={text('OrderStatus.Remark')}>
              <Input.TextArea maxLength={255} rows={3} />
            </Form.Item>
          </div>
        </FormSection>
      </Form>
    </EditorDrawer>
  )
}
