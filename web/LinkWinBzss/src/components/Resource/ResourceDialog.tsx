import { saveResource } from '@/api/Common/Resource'
import type { ResourceRow as Row, FormValues } from '@/types/Common/Resource'
import { useEditGuard } from '@shared/hooks/useEditGuard'
import dialog from '@shared/components/ResourceDialog.module.css'
import { useServiceText } from '@/i18n/serviceLanguage'
import useLanguage from '@shared/i18n/useLanguage'
import MultiLangInput from '@shared/components/MultiLangInput'
import ContinueAdding from '@shared/components/ContinueAdding'
import { useLayoutEffect, useRef, useState, type ReactElement } from 'react'
import { useNavigate } from 'react-router-dom'
import { Form, type FormInstance, Input, InputNumber, Modal, Select, Switch, message } from 'antd'
import { ApiError } from '@/api'
import CitySelect from '@/components/CitySelect'
import ServiceStatusSelect from '@/components/Service/ServiceStatusSelect'
import CountrySelect, { type useCountries } from '@/components/CountrySelect'
import SuppTypeSelect from './SuppTypeSelect'
import type { FieldDef, ResourceFormDef } from '@/resources'
import styles from './ResourcePage.module.css'

type Props = {
  page?: {
    formClass: string
    fieldClass?: (field: FieldDef) => string | undefined
    render: (
      form: ReactElement,
      title: string,
      saving: boolean,
      formId: string,
      error: string,
      continueAdding: ReactElement,
      cancel: () => void
    ) => ReactElement
  }
  resource: ResourceFormDef & { key?: string }
  editing: Row | null | undefined
  countries?: ReturnType<typeof useCountries>
  typeOptions?: { value: number; label: string }[]
  feeItemOptions?: (
    id: unknown
  ) => { value: number; label: string; searchText: string; disabled?: boolean }[]
  fieldGroup?: {
    names: string[]
    before?: string
    render: (fields: ReactElement[]) => ReactElement
  }
  extraField?: { name: string; resetOn: string; render: (saving: boolean) => ReactElement }
  fixedValues?: FormValues
  defaults?: FormValues
  onCancel: () => void
  onSaved: (id: number, body: FormValues, keepAdding?: boolean) => void
}

export function ResourceDialog({
  page,
  resource,
  editing,
  countries,
  typeOptions,
  feeItemOptions,
  fieldGroup,
  extraField,
  fixedValues,
  defaults,
  onCancel,
  onSaved
}: Props) {
  const serviceText = useServiceText()
  const {
    ui,
    actionName,
    reference: { text }
  } = useLanguage()
  const navigate = useNavigate()
  // 在抽屉与独立页面间切换时保留已输入的字段。
  const [pageForm] = Form.useForm<FormValues>()
  const formRef = useRef<FormInstance<FormValues>>(null)
  const cityField = resource.fields.find((field) => field.control === 'city')
  const editFormId = `${resource.key ?? resource.path}-edit-form`
  const [saving, setSaving] = useState(false)
  const [keepAdding, setKeepAdding] = useState(
    editing === null && (resource.key === 'fee-items' || resource.key === 'fee-units')
  )
  const [failure, setFailure] = useState('')
  const guard = useEditGuard(onCancel, editing === null ? null : editing?.id)
  const locked = useRef(false)
  const focusAfterReset = useRef(false)
  useLayoutEffect(() => {
    if (saving || editing !== null || !focusAfterReset.current) return
    focusAfterReset.current = false
    // 编辑转新增时，等表单接收新增默认值后再重置。
    const instance = formRef.current
    instance?.resetFields()
    const frame = requestAnimationFrame(() =>
      instance?.focusField(
        resource.fields[0].control === 'multiLang'
          ? [resource.fields[0].name, 'zh']
          : resource.fields[0].name
      )
    )
    return () => cancelAnimationFrame(frame)
  }, [saving, editing, pageForm, resource.fields])

  const initialValues: FormValues = { ...defaults }
  for (const field of resource.fields) {
    if (editing) initialValues[field.name] = toFormValue(field, editing[field.name])
    else if (field.defaultValue !== undefined) initialValues[field.name] = field.defaultValue
  }

  async function save(values: FormValues) {
    if (locked.current) return
    const body: FormValues = {}
    for (const field of resource.fields) body[field.name] = normalize(field, values[field.name])
    if (extraField) body[extraField.name] = values[extraField.name]
    setFailure('')
    locked.current = true
    setSaving(true)
    try {
      const result = await saveResource(resource, editing?.id, { ...body, ...fixedValues })
      message.success(ui('Message.Saved'))
      guard.clear()
      onSaved(editing?.id ?? result, body, keepAdding)
      if (keepAdding) focusAfterReset.current = true
    } catch (error) {
      if (error instanceof ApiError && error.status === 401)
        void navigate('/login', { replace: true })
      else if (page) setFailure(error instanceof Error ? error.message : ui('Message.SaveFailed'))
      else message.error(error instanceof Error ? error.message : ui('Message.SaveFailed'))
    } finally {
      locked.current = false
      setSaving(false)
    }
  }

  function renderField(field: FieldDef) {
    if (field.control === 'feeItem' || field.control === 'serviceStatus')
      return (
        <Form.Item key={field.name} noStyle dependencies={['servItemId', 'servTypeId']}>
          {({ getFieldValue }) =>
            renderControl(field, getFieldValue('servItemId'), getFieldValue('servTypeId'))
          }
        </Form.Item>
      )
    return renderControl(field)
  }
  function renderControl(field: FieldDef, serviceId?: unknown, typeId?: unknown) {
    if (field.control === 'multiLang')
      return (
        <MultiLangInput
          key={field.name}
          name={field.name}
          label={field.label}
          maxLength={field.maxLength ?? 250}
        />
      )
    return (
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
                  ...(field.name === 'nameAr' ? { whitespace: true } : {}),
                  message: ui(field.control ? 'Form.SelectNamed' : 'Form.Fill', {
                    name: field.label
                  })
                }
              ]
            : undefined
        }
        valuePropName={field.type === 'bool' ? 'checked' : 'value'}
      >
        {field.control === 'suppTypes' ? (
          <SuppTypeSelect multiple />
        ) : field.control === 'suppType' ? (
          <SuppTypeSelect />
        ) : field.control === 'lookup' ? (
          <Select
            options={field.options?.filter(
              (option) =>
                !option.disabled &&
                (!option.servKindId || option.servKindId === fixedValues?.servKindId)
            )}
            loading={!field.options}
            disabled={field.options ? undefined : true}
            showSearch={{
              filterOption: (input, option) =>
                (option?.searchText ?? option?.label ?? '')
                  .toLowerCase()
                  .includes(input.trim().toLowerCase())
            }}
            placeholder={ui('Form.SelectNamed', { name: field.label })}
            notFoundContent={field.name === 'feeUnitId' ? text('FeeUnit.None') : ui('Button.Empty')}
            labelRender={({ label }) =>
              label ??
              (field.options
                ? field.name === 'feeUnitId'
                  ? text('FeeUnit.Reselect')
                  : ui('Form.SelectNamed', { name: field.label })
                : ui('Message.LoadingHint'))
            }
          />
        ) : field.control === 'serviceStatus' ? (
          <ServiceStatusSelect
            kindId={Number(fixedValues?.servKindId)}
            serviceId={Number(serviceId)}
            typeId={resource.key === 'serv4-item-attns' ? Number(typeId ?? 0) : undefined}
          />
        ) : field.control === 'feeItem' ? (
          <Select
            options={feeItemOptions?.(serviceId)}
            showSearch={{ optionFilterProp: 'searchText' }}
            placeholder={serviceText('Serv4ItemCost.Search')}
            notFoundContent={serviceText('Serv4ItemCost.NoItem')}
          />
        ) : field.control === 'optionType' ? (
          <Select
            options={typeOptions}
            showSearch={{ optionFilterProp: 'label' }}
            placeholder={serviceText('Serv1Kind.Search', { name: field.label })}
            notFoundContent={serviceText('Serv1Kind.NotFound', { name: field.label })}
          />
        ) : field.control === 'country' && countries ? (
          <CountrySelect countries={countries} />
        ) : field.control === 'city' ? (
          <CitySelect allowClear={!field.required} />
        ) : field.type === 'number' ? (
          <InputNumber
            style={{ width: '100%' }}
            {...(field.integer ? { precision: 0, min: -2147483648, max: 2147483647 } : {})}
          />
        ) : field.type === 'bool' ? (
          <Switch />
        ) : field.type === 'date' ? (
          <Input type="date" />
        ) : field.type === 'textarea' ? (
          <Input.TextArea rows={3} maxLength={field.maxLength} />
        ) : (
          <Input
            maxLength={field.maxLength}
            dir={partner || field.name === 'nameAr' ? 'auto' : undefined}
            placeholder={page ? ui('Form.Enter', { name: field.label }) : undefined}
          />
        )}
      </Form.Item>
    )
  }

  const partner = [
    '/base/customer',
    '/base/supplier',
    '/base/cs-receiver',
    '/base/consignee'
  ].includes(resource.path)
  const twoColumn = resource.fields.length > 6
  const vertical =
    Boolean(page) ||
    partner ||
    twoColumn ||
    resource.key === 'serv4-item-attns' ||
    resource.key === 'serv5-attns'
  function renderFields() {
    if (!fieldGroup) return resource.fields.map(renderField)
    const grouped = resource.fields.filter((field) => fieldGroup.names.includes(field.name))
    const rest = resource.fields.filter((field) => !fieldGroup.names.includes(field.name))
    const before = rest.findIndex((field) => field.name === fieldGroup.before)
    const index = before < 0 ? rest.length : before
    return (
      <>
        {rest.slice(0, index).map(renderField)}
        {fieldGroup.render(grouped.map(renderField))}
        {rest.slice(index).map(renderField)}
      </>
    )
  }

  const modalFormClass = [
    dialog.form,
    partner ? styles.partnerForm : undefined,
    twoColumn ? dialog.twoColumn : undefined
  ]
    .filter(Boolean)
    .join(' ')

  const form = (
    <Form<FormValues>
      ref={formRef}
      form={page ? pageForm : undefined}
      id={editFormId}
      key={editing ? String(editing.id) : 'create'}
      initialValues={initialValues}
      layout={vertical ? 'vertical' : 'horizontal'}
      disabled={saving}
      scrollToFirstError={{ block: 'center', focus: true }}
      colon={false}
      labelAlign="start"
      labelCol={vertical ? undefined : { flex: '96px' }}
      wrapperCol={vertical ? undefined : { flex: 'auto' }}
      size="middle"
      className={page?.formClass ?? modalFormClass}
      onValuesChange={(changed) => {
        guard.mark()
        if (feeItemOptions && 'servItemId' in changed)
          formRef.current?.setFieldValue('feeItemId', undefined)
        if (
          ('servItemId' in changed || 'servTypeId' in changed) &&
          resource.fields.some((field) => field.control === 'serviceStatus')
        )
          formRef.current?.setFieldValue('servStatusId', null)
        if (extraField && extraField.resetOn in changed)
          formRef.current?.setFieldValue(extraField.name, undefined)
        // 只在用户改选国家时清空城市，编辑回填和字典加载都不能覆盖历史名称。
        if (cityField && 'countryId' in changed)
          formRef.current?.setFieldValue(cityField.name, undefined)
      }}
      onFinish={(values) => void save(values)}
    >
      {renderFields()}
      {extraField && (
        <div className={twoColumn ? dialog.fullSpan : undefined}>
          <Form.Item name={extraField.name} noStyle>
            {extraField.render(saving)}
          </Form.Item>
        </div>
      )}
    </Form>
  )
  const title = actionName(ui(editing ? 'Button.Edit' : 'Button.Create'), resource.title)
  if (page)
    return page.render(
      form,
      title,
      saving,
      editFormId,
      failure,
      <ContinueAdding checked={keepAdding} onChange={setKeepAdding} disabled={saving} />,
      () => {
        if (!saving) guard.cancel()
      }
    )
  return (
    <Modal
      title={title}
      open={editing !== undefined}
      afterClose={() => setKeepAdding(false)}
      footer={(buttons) => (
        <ContinueAdding checked={keepAdding} onChange={setKeepAdding} disabled={saving}>
          {buttons}
        </ContinueAdding>
      )}
      width={twoColumn ? 680 : 560}
      centered
      className={dialog.dialog}
      classNames={{ container: dialog.container, body: dialog.body }}
      confirmLoading={saving}
      okButtonProps={{
        'aria-keyshortcuts': 'Control+S Meta+S',
        htmlType: 'submit',
        form: editFormId
      }}
      onCancel={() => {
        if (!locked.current) guard.cancel()
      }}
      destroyOnHidden
    >
      {/* 让表单实例随弹窗内容一起销毁。StrictMode 会重放清理，此时清空实例会丢失初值。 */}
      {form}
    </Modal>
  )
}

function toFormValue(field: FieldDef, value: FormValues[string]): FormValues[string] {
  if (field.type === 'date' && typeof value === 'string') return value.slice(0, 10)
  return value
}

function normalize(field: FieldDef, value: FormValues[string]) {
  if (field.control === 'suppTypes') return Array.isArray(value) ? value : []
  if (field.control === 'multiLang') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
    return Object.fromEntries(
      Object.entries(value).map(([code, text]) => [code, text?.trim() || null])
    )
  }
  if (field.type === 'bool') return Boolean(value)
  if (field.type === 'number') {
    if (value === undefined || value === null || value === '') return null
    return Number(value)
  }
  if (field.type === 'date') {
    if (typeof value !== 'string' || value.trim() === '') return null
    return value.trim()
  }
  if (typeof value !== 'string' || value.trim() === '') return field.required ? '' : null
  if (field.control === 'city') return value
  return value.trim()
}
