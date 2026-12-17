import { useRef, useState, type ReactElement } from 'react'
import { useNavigate } from 'react-router-dom'
import { Form, type FormInstance, Input, InputNumber, Modal, Select, Switch, message } from 'antd'
import { ApiError, api } from '@/api'
import CitySelect from '@/components/CitySelect'
import CountrySelect, { type useCountries } from '@/components/CountrySelect'
import SuppTypeSelect from './SuppTypeSelect'
import type { FieldDef, ResourceFormDef } from '@/resources'
import styles from './ResourcePage.module.css'

type Row = { id: number } & Record<string, unknown>
type FormValues = Record<string, string | number | number[] | boolean | null | undefined>

type Props = {
  page?: {
    formClass: string
    fieldClass?: (field: FieldDef) => string | undefined
    render: (
      form: ReactElement,
      title: string,
      saving: boolean,
      formId: string,
      error: string
    ) => ReactElement
  }
  resource: ResourceFormDef & { key?: string }
  editing: Row | null | undefined
  countries?: ReturnType<typeof useCountries>
  typeOptions?: { value: number; label: string }[]
  feeItemOptions?: { value: number; label: string }[]
  extraField?: { name: string; resetOn: string; render: (saving: boolean) => ReactElement }
  fixedValues?: FormValues
  defaults?: FormValues
  onCancel: () => void
  onSaved: (id: number, body: FormValues) => void
}

export function ResourceDialog({
  page,
  resource,
  editing,
  countries,
  typeOptions,
  feeItemOptions,
  extraField,
  fixedValues,
  defaults,
  onCancel,
  onSaved
}: Props) {
  const navigate = useNavigate()
  // 在抽屉与独立页面间切换时保留已输入的字段。
  const [pageForm] = Form.useForm<FormValues>()
  const formRef = useRef<FormInstance<FormValues>>(null)
  const cityField = resource.fields.find((field) => field.control === 'city')
  const editFormId = `${resource.key ?? resource.path}-edit-form`
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState('')
  const initialValues: FormValues = { ...defaults }
  for (const field of resource.fields) {
    if (editing) initialValues[field.name] = toFormValue(field, editing[field.name])
    else if (field.defaultValue !== undefined) initialValues[field.name] = field.defaultValue
  }

  async function save(values: FormValues) {
    if (saving) return
    const body: FormValues = {}
    for (const field of resource.fields) body[field.name] = normalize(field, values[field.name])
    if (extraField) body[extraField.name] = values[extraField.name]
    const path = (resource.apiRoot ?? '/bzss/api') + resource.path
    setFailure('')
    setSaving(true)
    try {
      const result = await api<number>(editing ? path + '/' + editing.id : path, {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify({ ...body, ...fixedValues })
      })
      message.success('保存成功')
      onSaved(editing?.id ?? result, body)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) navigate('/login', { replace: true })
      else if (page) setFailure(error instanceof Error ? error.message : '保存失败')
      else message.error(error instanceof Error ? error.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  const form = (
    <Form<FormValues>
      ref={formRef}
      form={page ? pageForm : undefined}
      id={editFormId}
      key={editing ? String(editing.id) : 'create'}
      initialValues={initialValues}
      layout={page ? 'vertical' : 'horizontal'}
      disabled={page && saving}
      scrollToFirstError={page ? { block: 'center', focus: true } : false}
      colon={false}
      labelAlign="start"
      labelCol={page ? undefined : { flex: '96px' }}
      wrapperCol={page ? undefined : { flex: 'auto' }}
      size={page ? 'large' : 'small'}
      className={page?.formClass ?? styles.editForm}
      requiredMark={(label, { required }) =>
        required ? (
          <>
            {label}
            <span className={styles.requiredMark} aria-hidden="true">
              *
            </span>
          </>
        ) : (
          label
        )
      }
      onValuesChange={(changed) => {
        if (extraField && extraField.resetOn in changed)
          formRef.current?.setFieldValue(extraField.name, undefined)
        // 只在用户改选国家时清空城市，编辑回填和字典加载都不能覆盖历史名称。
        if (cityField && 'countryId' in changed)
          formRef.current?.setFieldValue(cityField.name, undefined)
      }}
      onFinish={save}
    >
      {resource.fields.map((field) => (
        <Form.Item
          key={field.name}
          className={page?.fieldClass?.(field)}
          name={field.name}
          label={field.label}
          rules={
            field.required
              ? [
                  {
                    required: true,
                    message: field.control ? '请选择' + field.label : `请填写${field.label}`
                  }
                ]
              : undefined
          }
          valuePropName={field.type === 'bool' ? 'checked' : 'value'}
        >
          {field.control === 'suppType' ? (
            <SuppTypeSelect />
          ) : field.control === 'feeItem' ? (
            <Select
              options={feeItemOptions}
              showSearch={{ optionFilterProp: 'label' }}
              placeholder="搜索费用项目名称"
              notFoundContent="未找到匹配的费用项目"
            />
          ) : field.control === 'optionType' ? (
            <Select
              options={typeOptions}
              showSearch={{ optionFilterProp: 'label' }}
              placeholder={`搜索${field.label}名称或编码`}
              notFoundContent={`未找到匹配的${field.label}`}
            />
          ) : field.control === 'country' && countries ? (
            <CountrySelect countries={countries} />
          ) : field.control === 'city' ? (
            <CitySelect allowClear={!field.required} />
          ) : field.type === 'number' ? (
            <InputNumber style={{ width: '100%' }} />
          ) : field.type === 'bool' ? (
            <Switch />
          ) : field.type === 'date' ? (
            <Input type="date" />
          ) : field.type === 'textarea' ? (
            <Input.TextArea rows={3} />
          ) : (
            <Input placeholder={page ? `请输入${field.label}` : undefined} />
          )}
        </Form.Item>
      ))}
      {extraField && (
        <Form.Item name={extraField.name} noStyle>
          {extraField.render(saving)}
        </Form.Item>
      )}
    </Form>
  )
  const title = (editing ? '编辑' : '新增') + resource.title
  if (page) return page.render(form, title, saving, editFormId, failure)
  return (
    <Modal
      title={title}
      open={editing !== undefined}
      width={560}
      centered
      className={styles.editDialog}
      classNames={{ container: styles.dialogContainer, body: styles.dialogBody }}
      confirmLoading={saving}
      okButtonProps={{ htmlType: 'submit', form: editFormId }}
      onCancel={() => {
        if (!saving) onCancel()
      }}
      destroyOnHidden
    >
      {/* 让表单实例随弹窗内容一起销毁。StrictMode 会重放清理，此时清空实例会丢失初值。 */}
      {form}
    </Modal>
  )
}

function toFormValue(field: FieldDef, value: unknown): FormValues[string] {
  if (field.type === 'date' && typeof value === 'string') return value.slice(0, 10)
  return value as FormValues[string]
}

function normalize(field: FieldDef, value: FormValues[string]) {
  if (field.type === 'bool') return Boolean(value)
  if (field.type === 'number') {
    if (value === undefined || value === null || value === '') return null
    return Number(value)
  }
  if (field.type === 'date') {
    if (typeof value !== 'string' || value.trim() === '') return null
    return `${value.trim()}T00:00:00`
  }
  if (typeof value !== 'string' || value.trim() === '') return field.required ? '' : null
  if (field.control === 'city') return value
  return value.trim()
}
