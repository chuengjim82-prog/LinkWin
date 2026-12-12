export type FieldType = 'text' | 'number' | 'bool' | 'date'

export type FieldDef = {
  name: string
  label: string
  type: FieldType
  required?: boolean
  control?: 'country'
  /** 新增时的初始值。编辑仍使用接口返回的原值。 */
  defaultValue?: string | number | boolean | null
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
    key: 'companies',
    title: '公司主体',
    path: '/base/company',
    apiRoot: '/base/api',
    columns: [
      { dataIndex: 'cnName', title: '中文名' },
      { dataIndex: 'enName', title: '英文名' },
      { dataIndex: 'crNumber', title: '注册号' },
      { dataIndex: 'legalMan', title: '法人' },
      { dataIndex: 'regDate', title: '注册日期' },
      { dataIndex: 'countryId', title: '国家' },
      { dataIndex: 'cityName', title: '城市' },
      { dataIndex: 'statusS', title: '状态说明' },
      { dataIndex: 'phone', title: '电话' },
      { dataIndex: 'email', title: '邮箱' }
    ],
    fields: [
      { name: 'statusI', label: '状态', type: 'number', required: true },
      { name: 'statusS', label: '状态说明', type: 'text', required: true },
      { name: 'cnName', label: '中文名', type: 'text', required: true },
      { name: 'enName', label: '英文名', type: 'text', required: true },
      { name: 'crNumber', label: '注册号', type: 'text', required: true },
      { name: 'legalMan', label: '法人', type: 'text', required: true },
      { name: 'regDate', label: '注册日期', type: 'date', required: true },
      { name: 'countryId', label: '国家', type: 'number', required: true },
      { name: 'cityName', label: '城市', type: 'text', required: true },
      { name: 'address', label: '地址', type: 'text', required: true },
      { name: 'phone', label: '电话', type: 'text', required: true },
      { name: 'email', label: '邮箱', type: 'text', required: true },
      { name: 'remark', label: '备注', type: 'text' }
    ]
  },
  {
    key: 'countries',
    title: '国家信息',
    path: '/base/country',
    apiRoot: '/base/api',
    columns: [
      { dataIndex: 'code2', title: '二字码' },
      { dataIndex: 'code3', title: '三字码' },
      { dataIndex: 'cnName', title: '中文名' },
      { dataIndex: 'enName', title: '英文名' },
      { dataIndex: 'currency', title: '币种' },
      { dataIndex: 'timeZone', title: '时区' },
      { dataIndex: 'remark', title: '备注' }
    ],
    fields: [
      { name: 'code2', label: '二字码', type: 'text', required: true },
      { name: 'code3', label: '三字码', type: 'text', required: true },
      { name: 'cnName', label: '中文名', type: 'text', required: true },
      { name: 'enName', label: '英文名', type: 'text', required: true },
      { name: 'currency', label: '币种', type: 'text', required: true },
      { name: 'timeZone', label: '时区', type: 'number', required: true },
      { name: 'remark', label: '备注', type: 'text' }
    ]
  },
  {
    key: 'cities',
    title: '城市信息',
    path: '/base/city',
    apiRoot: '/base/api',
    columns: [
      { dataIndex: 'nameEn', title: '英文名' },
      { dataIndex: 'nameLc', title: '本地名' },
      { dataIndex: 'countryId', title: '国家' },
      { dataIndex: 'remark', title: '备注' }
    ],
    fields: [
      { name: 'nameEn', label: '英文名', type: 'text', required: true },
      { name: 'nameLc', label: '本地名', type: 'text', required: true },
      { name: 'countryId', label: '国家', type: 'number', control: 'country', required: true },
      { name: 'remark', label: '备注', type: 'text' }
    ]
  },
  {
    key: 'customers',
    title: '客户信息',
    path: '/base/customer',
    apiRoot: '/base/api',
    columns: [
      { dataIndex: 'code', title: '编码' },
      { dataIndex: 'nameCn', title: '中文名' },
      { dataIndex: 'nameEn', title: '英文名' },
      { dataIndex: 'countryId', title: '国家' },
      { dataIndex: 'cityName', title: '城市' },
      { dataIndex: 'contact', title: '联系人' },
      { dataIndex: 'phone', title: '电话' },
      { dataIndex: 'email', title: '邮箱' },
      { dataIndex: 'address', title: '地址' },
      { dataIndex: 'saleManId', title: '业务员' },
      { dataIndex: 'mercherId', title: '跟单员' },
      { dataIndex: 'isActived', title: '启用' },
      { dataIndex: 'remark', title: '备注' }
    ],
    fields: [
      { name: 'code', label: '编码', type: 'text', required: true },
      { name: 'nameCn', label: '中文名', type: 'text', required: true },
      { name: 'nameEn', label: '英文名', type: 'text', required: true },
      { name: 'countryId', label: '国家', type: 'number', required: true },
      { name: 'cityName', label: '城市', type: 'text' },
      { name: 'contact', label: '联系人', type: 'text' },
      { name: 'phone', label: '电话', type: 'text' },
      { name: 'email', label: '邮箱', type: 'text' },
      { name: 'address', label: '地址', type: 'text' },
      { name: 'saleManId', label: '业务员', type: 'number' },
      { name: 'mercherId', label: '跟单员', type: 'number' },
      { name: 'isActived', label: '启用', type: 'bool', defaultValue: true },
      { name: 'remark', label: '备注', type: 'text' }
    ]
  },
  {
    key: 'customer-receivers',
    title: '客户收货地址',
    path: '/base/cs-receiver',
    apiRoot: '/base/api',
    columns: [
      { dataIndex: 'customerId', title: '客户' },
      { dataIndex: 'countryId', title: '国家' },
      { dataIndex: 'contact', title: '联系人' },
      { dataIndex: 'phone', title: '电话' },
      { dataIndex: 'address', title: '地址' },
      { dataIndex: 'isActived', title: '启用' },
      { dataIndex: 'remark', title: '备注' }
    ],
    fields: [
      { name: 'customerId', label: '客户', type: 'number', required: true },
      { name: 'countryId', label: '国家', type: 'number', required: true },
      { name: 'contact', label: '联系人', type: 'text', required: true },
      { name: 'phone', label: '电话', type: 'text', required: true },
      { name: 'address', label: '地址', type: 'text', required: true },
      { name: 'isActived', label: '启用', type: 'bool' },
      { name: 'remark', label: '备注', type: 'text' }
    ]
  },
  {
    key: 'suppliers',
    title: '供应商信息',
    path: '/base/supplier',
    apiRoot: '/base/api',
    columns: [
      { dataIndex: 'code', title: '编码' },
      { dataIndex: 'nameEn', title: '英文名' },
      { dataIndex: 'nameCn', title: '中文名' },
      { dataIndex: 'nameLc', title: '本地名' },
      { dataIndex: 'countryId', title: '国家' },
      { dataIndex: 'suppType', title: '类别' },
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
      { name: 'countryId', label: '国家', type: 'number', required: true },
      { name: 'suppType', label: '类别', type: 'text', required: true },
      { name: 'contact', label: '联系人', type: 'text' },
      { name: 'phone', label: '电话', type: 'text' },
      { name: 'webUrl', label: '网址', type: 'text' },
      { name: 'address', label: '地址', type: 'text' },
      { name: 'isActived', label: '启用', type: 'bool', defaultValue: true },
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
