import styles from './Crud.module.css'
import dialog from '@shared/components/ResourceDialog.module.css'
import useLanguage from '@shared/i18n/useLanguage'
import MultiLangInput from '@shared/components/MultiLangInput'
import drawerStyles from '@shared/components/EditorDrawer.module.css'
import { useEffect, useMemo, useState } from 'react'
import { Form, TreeSelect } from 'antd'
import AppSelect from './AppSelect'
import EmployeePicker from './EmployeePicker'
import UserAppGrants from './UserAppGrants'
import type { Entity, ResourceDef } from '@/resources/types'
import { integerError } from '@/resources/formValues'
import { parentOptions, type TreeModel } from './tree'
import { canExpandMenu } from './menuType'

import { renderControl } from './ResourceFieldRenderer'

export function countResourceFormFields<E extends Entity, F extends object, C, U>(
  resource: ResourceDef<E, F, C, U>
) {
  const base = resource.fields.filter(
    (field) => field.form !== false && field.formName !== undefined
  ).length
  return base + (resource.path === '/auth/user' ? 1 : 0)
}

export default function ResourceEditForm<E extends Entity, F extends object, C, U>({
  formId,
  layout = 'horizontal',
  twoColumn,
  resource,
  editingId,
  initialValues,
  treeModel,
  onEdited,
  onSubmit,
  active,
  saving
}: {
  formId: string
  layout?: 'horizontal' | 'vertical' | 'drawer'
  twoColumn?: boolean
  resource: ResourceDef<E, F, C, U>
  editingId: number | null
  initialValues: F
  treeModel: TreeModel<E> | undefined
  onEdited: () => void
  onSubmit: (values: F) => Promise<void>
  active: boolean
  saving: boolean
}) {
  const { ui, reference, rtl } = useLanguage()
  const [form] = Form.useForm<F>()
  const [manuallySelected, setManuallySelected] = useState<ReadonlySet<keyof F>>(new Set())
  const watchedApp = Form.useWatch((values: F) => resource.tree?.form.appId?.(values), {
    form,
    preserve: true
  })
  const appsId = watchedApp === undefined ? resource.tree?.form.appId?.(initialValues) : watchedApp
  const candidates = useMemo(
    () => (treeModel ? parentOptions(treeModel, editingId, appsId) : []),
    [treeModel, editingId, appsId]
  )
  const hasChildren = editingId !== null && Boolean(treeModel?.children.get(editingId)?.length)
  const menu = resource.path === '/auth/apps-menu'
  const expandable = Form.useWatch((values: F) => menu && canExpandMenu(values, hasChildren), form)
  const app = resource.path === '/auth/apps-info'
  const company = resource.path === '/basc/company'
  const permission = ['/auth/crud-info', '/auth/crud-item', '/auth/data-info'].includes(
    resource.path
  )
  const localizedTree = menu || permission
  const parentHint = localizedTree ? reference.text('AppsMenu.SelectParent') : '请选择上级或顶级'
  const rootTitle =
    reference.page(resource.path)?.field('Root', `顶级${resource.title}`) ?? `顶级${resource.title}`
  const options = [
    { id: 0, pId: -1, value: 0, title: rootTitle, searchText: rootTitle },
    ...candidates
  ]

  useEffect(() => {
    // clearOnDestroy 也会在 StrictMode 试卸载时清空存储；连接后恢复本次初始值。
    form.resetFields()
  }, [form])

  const useTwoColumn = layout !== 'drawer' && (twoColumn ?? countResourceFormFields(resource) > 6)
  const formClassName =
    layout === 'drawer'
      ? `${drawerStyles.fields} ${drawerStyles.stacked} ${styles.drawerForm}`
      : layout === 'vertical' && !useTwoColumn
        ? drawerStyles.fields
        : useTwoColumn
          ? `${dialog.form ?? ''} ${dialog.twoColumn ?? ''}`
          : (dialog.form ?? '')

  return (
    <Form<F>
      id={formId}
      form={form}
      initialValues={initialValues}
      clearOnDestroy
      layout={layout === 'drawer' || useTwoColumn ? 'vertical' : layout}
      className={formClassName}
      size="middle"
      scrollToFirstError={{ block: 'center', focus: true }}
      colon={false}
      labelAlign={rtl ? 'right' : 'left'}
      {...(layout === 'horizontal' && !useTwoColumn
        ? {
            labelCol: { flex: '96px' },
            wrapperCol: { flex: 'auto' }
          }
        : { disabled: saving })}
      onFinish={(values) => {
        // 提交函数内部处理失败并释放锁，表单回调只负责触发。
        // 菜单暂不展示打开方式，提交时保留初始值。
        void onSubmit(menu ? { ...initialValues, ...values } : values)
      }}
      onValuesChange={(changed: Partial<F>, values: F) => {
        onEdited()
        const binding = resource.tree?.form
        const defaultBinding = binding?.defaultFromParent
        if (
          editingId === null &&
          binding &&
          defaultBinding &&
          Object.hasOwn(changed, binding.parentField) &&
          !manuallySelected.has(defaultBinding.field)
        ) {
          const parentId = binding.parentId(values)
          // 清空或非法上级交给原校验处理，不把它误当成顶级。
          if (parentId === 0 || candidates.some((option) => option.value === parentId)) {
            if (typeof parentId === 'number')
              form.setFieldValue(defaultBinding.field, defaultBinding.value(parentId))
          }
        }
        if (
          treeModel &&
          binding?.appField &&
          binding.appId &&
          Object.hasOwn(changed, binding.appField)
        ) {
          const parentId = binding.parentId(values)
          if (
            parentId !== 0 &&
            !parentOptions(treeModel, editingId, binding.appId(values)).some(
              (option) => option.value === parentId
            )
          ) {
            form.setFieldValue(binding.parentField, undefined)
          }
        }
      }}
    >
      {resource.fields
        .filter((field) => field.form !== false)
        .map((field) => {
          if (field.formName === undefined) return null
          if (field.kind === 'multiLang')
            return (
              <MultiLangInput
                {...(field.maxLength ? { maxLength: field.maxLength } : {})}
                key={field.name}
                name={field.name}
                label={field.label}
              />
            )
          const hint =
            resource.path === '/auth/crud-item' && field.name === 'apiPath'
              ? reference.text('CrudItem.PathHint')
              : resource.path === '/auth/crud-item' && field.name === 'action'
                ? reference.text('CrudItem.ActionHint')
                : resource.path === '/auth/crud-info' && field.name === 'dataInfoId'
                  ? reference.text('CrudInfo.ResourceHint')
                  : undefined
          const isParent = Boolean(treeModel && field.name === 'parentId')
          const lockedApp = Boolean(resource.tree?.appId && field.name === 'appsId' && hasChildren)
          const required =
            isParent ||
            (field.kind === 'number' && !field.nullable) ||
            (field.required &&
              !(field.kind === 'password' && field.name === 'password' && editingId))
          return (
            <Form.Item<F>
              key={field.name}
              name={field.formName}
              label={field.label}
              hidden={
                menu &&
                field.name === 'isExpand' &&
                !(expandable ?? canExpandMenu(initialValues, hasChildren))
              }
              valuePropName={field.kind === 'bool' ? 'checked' : 'value'}
              {...(isParent && field.nullable
                ? { getValueProps: (value: unknown) => ({ value: value === null ? 0 : value }) }
                : field.formControl === 'httpMethod'
                  ? {
                      getValueProps: (value: unknown) => ({
                        value: value === '' ? undefined : value
                      })
                    }
                  : {})}
              {...(isParent && field.nullable
                ? {
                    normalize: (value: unknown, previous: unknown) => {
                      // null 与 0 均显示为顶级；保留未改动的旧 0，移回顶级则使用 null。
                      return value === 0 && previous !== 0 ? null : value
                    }
                  }
                : {})}
              {...(isParent ? { required: true } : {})}
              extra={
                lockedApp
                  ? localizedTree
                    ? reference.text('AppsMenu.AppLocked')
                    : '存在下级节点，请先调整下级节点后再修改所属应用'
                  : editingId !== null &&
                      field.formControl === 'menuType' &&
                      field.initialValue(initialValues) === undefined
                    ? reference.text('AppsMenu.InvalidType')
                    : hint
              }
              rules={[
                ...('maxLength' in field && field.maxLength
                  ? [
                      {
                        max: field.maxLength,
                        message:
                          app || permission || company
                            ? reference.text('AppsInfo.MaxLength', {
                                name: field.label,
                                max: field.maxLength
                              })
                            : `${field.label}不能超过${field.maxLength}个字符`
                      }
                    ]
                  : []),
                ...(isParent
                  ? [
                      { required: !field.nullable, message: parentHint },
                      {
                        validator: (_rule: unknown, value: unknown): Promise<void> =>
                          value === 0 ||
                          (field.nullable && value === null) ||
                          candidates.some((option) => option.value === value)
                            ? Promise.resolve()
                            : Promise.reject(
                                new Error(
                                  localizedTree
                                    ? reference.text('AppsMenu.InvalidParent')
                                    : '上级不合法，请重新选择'
                                )
                              )
                      }
                    ]
                  : required
                    ? [
                        {
                          required: true,
                          message: ui(
                            field.kind === 'icon' || field.formControl
                              ? 'Form.SelectNamed'
                              : 'Form.Enter',
                            { name: field.label }
                          )
                        }
                      ]
                    : []),
                ...(field.kind === 'number'
                  ? [
                      {
                        validator: (_rule: unknown, value: unknown): Promise<void> => {
                          const error = integerError(
                            value,
                            field.label,
                            field.numberKind,
                            isParent ? !field.nullable : Boolean(required)
                          )
                          if (!error) return Promise.resolve()
                          const localized =
                            resource.path === '/basc/country' ||
                            resource.path === '/basc/city' ||
                            company
                          const message =
                            localizedTree || app
                              ? value == null
                                ? ui(field.formControl ? 'Form.SelectNamed' : 'Form.Enter', {
                                    name: field.label
                                  })
                                : reference.text(
                                    localizedTree ? 'AppsMenu.Integer' : 'AppsInfo.Integer'
                                  )
                              : !localized
                                ? error
                                : value == null
                                  ? ui('Form.Enter', { name: field.label })
                                  : reference.text(
                                      resource.path === '/basc/country'
                                        ? 'Country.InvalidNumber'
                                        : company
                                          ? 'Company.InvalidNumber'
                                          : 'City.InvalidNumber'
                                    )
                          return Promise.reject(new Error(message))
                        }
                      }
                    ]
                  : [])
              ]}
            >
              {isParent ? (
                <TreeSelect
                  style={{ width: '100%' }}
                  showSearch={{ treeNodeFilterProp: 'searchText' }}
                  allowClear
                  treeDefaultExpandAll
                  treeDataSimpleMode={{ id: 'id', pId: 'pId', rootPId: -1 }}
                  treeData={options}
                  placeholder={parentHint}
                />
              ) : lockedApp ? (
                <AppSelect active={active} disabled />
              ) : (
                renderControl(
                  field,
                  Boolean(editingId),
                  active,
                  saving || (field.formControl === 'dataType' && Boolean(hasChildren)),
                  field.initialValue(initialValues),
                  reference,
                  () => setManuallySelected((current) => new Set(current).add(field.name))
                )
              )}
            </Form.Item>
          )
        })}
      {resource.path === '/auth/user' && (
        <>
          <Form.Item name="employeeId" label={reference.text('User.employeeName')}>
            <EmployeePicker userId={editingId} disabled={!active || saving} />
          </Form.Item>
          <div className={useTwoColumn ? dialog.fullSpan : undefined}>
            <Form.Item name="grants" noStyle>
              <UserAppGrants userId={editingId} disabled={!active || saving} />
            </Form.Item>
          </div>
        </>
      )}
    </Form>
  )
}
