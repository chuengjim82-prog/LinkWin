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
    { dataIndex: 'nameEn', title: '英文名' },
    { dataIndex: 'nameCn', title: '中文名' },
    { dataIndex: 'nameLc', title: '本地名' },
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
    { name: 'nameEn', label: '英文名', type: 'text', required: true },
    { name: 'nameCn', label: '中文名', type: 'text', required: true },
    { name: 'nameLc', label: '本地名', type: 'text', required: true },
    { name: 'countryId', label: '国家', type: 'number', control: 'country', required: true },
    { name: 'suppType', label: '类别', type: 'text', control: 'suppType', required: true },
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
      label: text?.field(field.name, field.label) ?? field.label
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
            <div className={`${editor.fields} ${editor.twoColumn}`}>{fields}</div>
          </FormSection>
        )
      }}
    />
  )
}
