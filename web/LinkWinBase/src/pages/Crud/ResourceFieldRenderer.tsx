import { featureTypes, resourceTypes } from './permissionTypes'
import LanguageSelect from './LanguageSelect'
import IntegerInput from './IntegerInput'
import { DatePicker, Input, Select, Switch } from 'antd'
import IconPicker from '@/components/IconPicker'
import DepartmentSelect from '@/components/DepartmentSelect'
import UserSelect from '@/components/UserSelect'
import AppSelect from './AppSelect'
import type { FieldDef } from '@/resources/types'
import styles from './Crud.module.css'
import CrudInfoSelect from './CrudInfoSelect'
import CrudRelationSelect from './CrudRelationSelect'
import type { referenceTexts } from '@shared/i18n/reference'
import { appsMenuTypeOptions, localizedMenuType } from './menuType'
import { datePartOptions } from '@/resources/forms/Basc/Codex'

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS']

export function renderControl<E, F>(
  field: FieldDef<E, F>,
  editing: boolean,
  active: boolean,
  saving: boolean,
  initialValue: unknown,
  reference: ReturnType<typeof referenceTexts>,
  onManualSelect: () => void
) {
  if (
    field.formControl === 'dataInfoId' ||
    field.formControl === 'crudRole' ||
    field.formControl === 'dataRole' ||
    field.formControl === 'crudInfoId'
  )
    return <CrudRelationSelect kind={field.formControl} active={active} disabled={saving} />
  if (field.formControl === 'language') return <LanguageSelect active={active} disabled={saving} />
  if (field.formControl === 'app') return <AppSelect active={active} disabled={saving} />
  if (field.formControl === 'user') return <UserSelect active={active} disabled={saving} />
  if (field.formControl === 'crudInfo') return <CrudInfoSelect active={active} disabled={saving} />
  if (field.formControl === 'dateOnly') return <Input type="date" disabled={!active || saving} />
  if (field.formControl === 'crudType')
    return <Select disabled={!active || saving} options={featureTypes(reference.text)} />
  if (field.formControl === 'datePart')
    return <Select options={datePartOptions(reference.text)} disabled={!active || saving} />
  if (field.formControl === 'dataType')
    return <Select options={resourceTypes(reference.text)} disabled={!active || saving} />
  if (field.formControl === 'menuType') {
    return (
      <Select
        options={appsMenuTypeOptions.map(({ value }) => ({
          value,
          label: localizedMenuType(value, reference.text)
        }))}
        showSearch={false}
        allowClear={false}
        placeholder={reference.text('AppsMenu.SelectType')}
        disabled={!active || saving}
        // onSelect 也捕获用户再次选择当前默认项，不能仅依赖值变化事件。
        onSelect={onManualSelect}
      />
    )
  }
  if (field.formControl === 'httpMethod') {
    const options = HTTP_METHODS.map((method) => ({ value: method, label: method }))
    // 历史值只来自本次编辑的原记录，切换标准方法后仍可恢复，不转换大小写。
    if (
      editing &&
      typeof initialValue === 'string' &&
      initialValue &&
      !HTTP_METHODS.includes(initialValue)
    ) {
      options.push({
        value: initialValue,
        label: reference.text('CrudItem.Legacy', { method: initialValue })
      })
    }
    return (
      <Select
        options={options}
        placeholder={reference.text('CrudItem.MethodHint')}
        disabled={!active || saving}
      />
    )
  }
  if (field.formControl === 'department')
    return <DepartmentSelect active={active} disabled={saving} />
  if (field.kind === 'icon') return <IconPicker active={active} disabled={saving} />
  if (field.kind === 'bool') return <Switch />
  if (field.kind === 'number') return <IntegerInput style={{ width: '100%' }} controls={false} />
  if (field.kind === 'date') {
    // 上下空间都不足时平移到可视区域；清除默认偏移，避免边缘仍被裁切 4px。
    return (
      <DatePicker
        aria-label={field.label}
        format="YYYY-MM-DD"
        style={{ width: '100%' }}
        classNames={{ popup: { root: styles.datePopup ?? '' } }}
        popupAlign={{
          offset: [0, 0],
          overflow: { adjustX: true, adjustY: true, shiftX: true, shiftY: true }
        }}
      />
    )
  }
  if (field.kind === 'password') {
    return (
      <Input.Password
        placeholder={
          editing
            ? reference.text(
                field.name === 'password' ? 'User.KeepPassword' : 'AppsInfo.KeepSecret'
              )
            : undefined
        }
      />
    )
  }
  if (field.kind === 'textarea') return <Input.TextArea rows={3} />
  return <Input />
}
