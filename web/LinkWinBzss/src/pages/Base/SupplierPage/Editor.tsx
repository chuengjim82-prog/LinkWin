import { businessRoot } from '@/api/Common/Paths'
import { CatalogEditor } from '@/components/Resource/CatalogControls'
import type { ComponentProps } from 'react'
import type { ResourceDef } from '@/resources'
import useLanguage from '@shared/i18n/useLanguage'
import FormSection from '@shared/components/FormSection'
import editor from '@shared/components/EditorDrawer.module.css'

export const supplierDefinition: ResourceDef = {
  key: 'suppliers',
  title: '供应商信息',
  path: '/base/supplier',
  apiRoot: businessRoot,
  columns: [
    { dataIndex: 'code', title: '编码' },
    { dataIndex: 'countryId', title: '国家' },
    { dataIndex: 'suppType', title: '类别' },
    { dataIndex: 'sortIndex', title: '排序' },
    { dataIndex: 'contact', title: '联系人' },
    { dataIndex: 'phone', title: '电话' },
    { dataIndex: 'webUrl', title: '网址' },
    { dataIndex: 'address', title: '地址' },
    { dataIndex: 'isActived', title: '启用' },
    { dataIndex: 'remark', title: '备注' }
  ],
  fields: [
    { name: 'code', label: '编码', type: 'text', required: true },
    {
      name: 'names',
      label: '名称',
      type: 'text',
      control: 'multiLang',
      maxLength: 200,
      required: true
    },
    { name: 'countryId', label: '国家', type: 'number', control: 'country', required: true },
    { name: 'suppTypes', label: '类别', type: 'text', control: 'suppTypes', required: true },
    { name: 'sortIndex', label: '排序', type: 'number', integer: true },
    { name: 'isActived', label: '启用', type: 'bool', defaultValue: true },
    { name: 'contact', label: '联系人', type: 'text' },
    { name: 'phone', label: '电话', type: 'text' },
    { name: 'webUrl', label: '网址', type: 'text' },
    { name: 'address', label: '地址', type: 'text' },
    { name: 'remark', label: '备注', type: 'textarea' }
  ]
}

export function useSupplierDefinition() {
  const { reference } = useLanguage()
  const text = reference.page(supplierDefinition.path)
  return {
    ...supplierDefinition,
    title: text?.title ?? supplierDefinition.title,
    manage: text?.manage ?? '供应商信息管理',
    fields: supplierDefinition.fields.map((field) => ({
      ...field,
      label:
        field.name === 'names'
          ? reference.text('Supplier.Name')
          : (text?.field(field.name === 'suppTypes' ? 'suppType' : field.name, field.label) ??
            field.label)
    })),
    columns: supplierDefinition.columns.map((col) => ({
      ...col,
      title: text?.field(col.dataIndex, col.title) ?? col.title
    }))
  }
}
export default function Editor(
  props: Pick<
    ComponentProps<typeof CatalogEditor>,
    'resource' | 'editing' | 'countries' | 'onCancel' | 'onSaved'
  >
) {
  const { ui } = useLanguage()
  return (
    <CatalogEditor
      {...props}
      mobileDrawer
      fieldGroup={{
        names: ['contact', 'phone', 'webUrl', 'address'],
        before: 'remark',
        render: (fields) => (
          <FormSection
            title={ui('Form.ContactSettings')}
            expandText={ui('Form.Expand')}
            collapseText={ui('Form.Collapse')}
          >
            <div className={editor.fields}>{fields}</div>
          </FormSection>
        )
      }}
    />
  )
}
