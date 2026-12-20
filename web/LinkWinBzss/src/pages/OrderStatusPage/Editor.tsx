import useLanguage from '@shared/i18n/useLanguage'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Form, Input, InputNumber, Select, Switch, AutoComplete, message } from 'antd'
import EditorDrawer from '@shared/components/EditorDrawer'
import styles from '@shared/components/EditorDrawer.module.css'
import ContinueAdding from '@shared/components/ContinueAdding'
import FormSection from '@shared/components/FormSection'
import MultiLangInput from '@shared/components/MultiLangInput'
import { levels, objects } from './options'
import { ApiError } from '@/api'
import { saveStatus } from '@/api/orderStatus'
import type { StatusInput, OrderStatus, StatusOptions, StatusScope } from '@/types/orderStatus'

type Values = Omit<StatusInput, 'servKindId' | 'servTypeId' | 'disColor' | 'remark'> & {
  servKindId?: number
  servTypeId?: number
  disColor?: string
  remark?: string
}
const colors = ['default', 'blue', 'green', 'cyan', 'orange', 'gold', 'purple', 'red'].map(
  (value) => ({ value })
)
const required = [{ required: true }]
function option(row: StatusScope) {
  return { value: row.id, label: row.displayName || row.code, disabled: !row.isActived }
}
function toInput(values: Values): StatusInput {
  return {
    ...values,
    statuss: values.statuss.trim(),
    servKindId: values.servKindId ?? null,
    servTypeId: values.servKindId ? (values.servTypeId ?? null) : null,
    disColor: values.disColor?.trim() || null,
    remark: values.remark?.trim() || null
  }
}

type Props = {
  row: OrderStatus | null
  options: StatusOptions
  onClose: () => void
  onSaved: () => void
}
export default function Editor({ row, options, onClose, onSaved }: Props) {
  const { ui } = useLanguage()
  const [form] = Form.useForm<Values>()
  const kind = Form.useWatch('servKindId', form)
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
      title={row ? '编辑订单状态' : '新增订单状态'}
      saving={saving}
      error={error}
      onCancel={onClose}
      footerStart={!row && <ContinueAdding checked={again} onChange={setAgain} disabled={saving} />}
    >
      <Form
        form={form}
        id="status-editor"
        colon={false}
        labelAlign="start"
        labelCol={{ flex: '106px' }}
        wrapperCol={{ flex: 'auto' }}
        disabled={saving}
        initialValues={
          row ?? {
            statusLevel: 1,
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
          <Form.Item name="statusLevel" label="状态层级" rules={required}>
            <Select options={levels} />
          </Form.Item>
          <Form.Item name="objectType" label="操作对象" rules={required}>
            <Select options={objects} />
          </Form.Item>
          <Form.Item name="servKindId" label="业务类型">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="全部业务类型"
              options={options.kinds.map(option)}
              onChange={() => form.setFieldValue('servTypeId', undefined)}
            />
          </Form.Item>
          <Form.Item name="servTypeId" label="业务子类">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder={kind ? '全部业务子类' : '请先选择业务类型'}
              disabled={!kind || saving}
              options={options.types.filter((t) => t.servKindId === kind).map(option)}
            />
          </Form.Item>
          <Form.Item
            name="statusi"
            label="状态值"
            rules={[
              ...required,
              { type: 'integer', min: 0, max: 255, message: '请输入 0 到 255 之间的整数' }
            ]}
          >
            <InputNumber min={0} max={255} precision={0} placeholder="0–255 的整数" />
          </Form.Item>
          <Form.Item
            name="statuss"
            label="状态码"
            rules={[
              {
                required: true,
                pattern: /^[A-Za-z0-9_.-]+$/,
                message: '状态码仅支持字母、数字、点、下划线和短横线'
              }
            ]}
          >
            <Input maxLength={50} placeholder="例如 Sea.Review" />
          </Form.Item>
          <MultiLangInput name="names" label="状态名" />
        </div>
        <FormSection title="显示与排序" defaultOpen>
          <div className={styles.fields}>
            <Form.Item name="disColor" label="显示颜色">
              <AutoComplete
                options={colors}
                placeholder="选择颜色或输入色值"
                maxLength={50}
                allowClear
              />
            </Form.Item>
            <Form.Item name="sortIndex" label="排序" rules={required}>
              <InputNumber min={0} max={255} precision={0} />
            </Form.Item>
            <Form.Item name="isVisibled" label="显示" valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item name="isFinished" label="结束状态" valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item name="isActived" label={ui('Button.Enable')} valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item name="remark" label="备注">
              <Input.TextArea maxLength={255} rows={3} />
            </Form.Item>
          </div>
        </FormSection>
      </Form>
    </EditorDrawer>
  )
}
