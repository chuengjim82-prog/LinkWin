export type FieldType = 'text' | 'number' | 'bool'

export type FieldDef = {
  name: string
  label: string
  type: FieldType
  required?: boolean
}

export type ColumnDef = {
  dataIndex: string
  title: string
}

export type ResourceDef = {
  key: string
  title: string
  path: string
  /** 网关前缀。币种数据在基础库，其余资源仍走业务库。 */
  apiRoot?: string
  columns: ColumnDef[]
  fields: FieldDef[]
}

export const resources: ResourceDef[] = [
  {
    key: 'currencies',
    title: '币种',
    path: '/base/currency',
    apiRoot: '/base/api',
    columns: [
      { dataIndex: 'code', title: '代码' },
      { dataIndex: 'name', title: '名称' },
      { dataIndex: 'symbol', title: '符号' },
      { dataIndex: 'remark', title: '备注' }
    ],
    fields: [
      { name: 'code', label: '代码', type: 'text', required: true },
      { name: 'name', label: '名称', type: 'text', required: true },
      { name: 'symbol', label: '符号', type: 'text', required: true },
      { name: 'remark', label: '备注', type: 'text' }
    ]
  },
  {
    key: 'option-types',
    title: '选项类型',
    path: '/basc/option-types',
    columns: [
      { dataIndex: 'code', title: '编码' },
      { dataIndex: 'name', title: '名称' },
      { dataIndex: 'sortIdx', title: '排序' },
      { dataIndex: 'remark', title: '备注' }
    ],
    fields: [
      { name: 'code', label: '编码', type: 'text', required: true },
      { name: 'name', label: '名称', type: 'text', required: true },
      { name: 'sortIdx', label: '排序', type: 'number' },
      { name: 'remark', label: '备注', type: 'text' }
    ]
  },
  {
    key: 'option-items',
    title: '选项项',
    path: '/basc/option-items',
    columns: [
      { dataIndex: 'typeId', title: '类型' },
      { dataIndex: 'itemId', title: '项编号' },
      { dataIndex: 'itemCode', title: '项编码' },
      { dataIndex: 'itemName', title: '项名称' },
      { dataIndex: 'sortIndex', title: '排序' },
      { dataIndex: 'remark', title: '备注' }
    ],
    fields: [
      { name: 'typeId', label: '类型', type: 'number', required: true },
      { name: 'itemId', label: '项编号', type: 'number', required: true },
      { name: 'itemCode', label: '项编码', type: 'text', required: true },
      { name: 'itemName', label: '项名称', type: 'text', required: true },
      { name: 'sortIndex', label: '排序', type: 'number' },
      { name: 'remark', label: '备注', type: 'text' }
    ]
  },
  {
    key: 'parameters',
    title: '参数',
    path: '/basc/parameters',
    columns: [
      { dataIndex: 'paramName', title: '名称' },
      { dataIndex: 'paramValue', title: '值' },
      { dataIndex: 'paramType', title: '类型' },
      { dataIndex: 'isSysParam', title: '系统参数' },
      { dataIndex: 'sortIndex', title: '排序' },
      { dataIndex: 'remark', title: '备注' }
    ],
    fields: [
      { name: 'paramName', label: '名称', type: 'text' },
      { name: 'paramValue', label: '值', type: 'text' },
      { name: 'paramType', label: '类型', type: 'text' },
      { name: 'isSysParam', label: '系统参数', type: 'bool' },
      { name: 'sortIndex', label: '排序', type: 'number' },
      { name: 'remark', label: '备注', type: 'text' }
    ]
  }
]

export function findResource(key: string | undefined) {
  return resources.find((item) => item.key === key)
}
