import type { ResourceDef } from '@/resources'

export const feeUnits: ResourceDef = {
  key: 'fee-units',
  title: '费用单位',
  path: '/base/fee-unit',
  columns: [
    { dataIndex: 'nameEn', title: '英文名' },
    { dataIndex: 'nameCn', title: '中文名' },
    { dataIndex: 'nameAr', title: '阿文名称' },
    { dataIndex: 'sortIndex', title: '排序' },
    { dataIndex: 'isActived', title: '启用' },
    { dataIndex: 'remark', title: '备注' }
  ],
  fields: [
    { name: 'nameEn', label: '英文名', type: 'text', required: true, maxLength: 100 },
    { name: 'nameCn', label: '中文名', type: 'text', required: true, maxLength: 100 },
    { name: 'nameAr', label: '阿文名称', type: 'text', required: true, maxLength: 250 },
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
