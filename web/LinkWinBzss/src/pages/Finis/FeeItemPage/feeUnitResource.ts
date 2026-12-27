import type { ResourceDef } from '@/resources'

export const feeUnits: ResourceDef = {
  key: 'fee-units',
  title: '费用单位',
  path: '/finis/fee-unit',
  columns: [
    { dataIndex: 'names', title: '单位名称' },
    { dataIndex: 'sortIndex', title: '排序' },
    { dataIndex: 'isActived', title: '启用' },
    { dataIndex: 'remark', title: '备注' }
  ],
  fields: [
    { name: 'names', label: '单位名称', type: 'text', control: 'multiLang', required: true },
    {
      name: 'sortIndex',
      label: '排序',
      type: 'number',
      required: true,
      defaultValue: 0,
      integer: true
    },
    { name: 'isActived', label: '启用', type: 'bool', defaultValue: true },
    { name: 'remark', label: '备注', type: 'textarea', maxLength: 255 }
  ]
}
