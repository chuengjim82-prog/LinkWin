export type FieldType = 'text' | 'textarea' | 'number' | 'bool' | 'date'

export type FieldDef = {
  name: string
  label: string
  type: FieldType
  required?: boolean
  maxLength?: number
  integer?: boolean
  control?: 'multiLang' | 'country' | 'city' | 'optionType' | 'suppType' | 'feeItem' | 'lookup'
  options?: { value: number; label: string; disabled?: boolean }[]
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

export type ResourceFormDef = Omit<ResourceDef, 'key' | 'columns'>

const optionNames: FieldDef[] = [
  { name: 'nameCn', label: '中文名', type: 'text', required: true },
  { name: 'nameEn', label: '英文名', type: 'text' },
  { name: 'nameAr', label: '阿文名', type: 'text' }
]

// 选项管理只注册 /options，类别与项目分别使用自己的接口和表单。
export const optionKinds: ResourceFormDef = {
  title: '选项类别',
  path: '/basc/option-kinds',
  fields: [
    { name: 'kindCode', label: '类别编码', type: 'text', required: true, maxLength: 100 },
    { name: 'names', label: '类别名称', type: 'text', control: 'multiLang', required: true },
    {
      name: 'sortIndex',
      label: '排序',
      type: 'number',
      integer: true,
      required: true,
      defaultValue: 0
    },
    { name: 'remark', label: '备注', type: 'textarea' }
  ]
}

export const serv1Kinds: ResourceFormDef = {
  title: '业务类型',
  path: '/base/serv1-kind',
  apiRoot: '/bzss/api',
  fields: [
    { name: 'code', label: '编码', type: 'text', required: true },
    { name: 'nameEn', label: '英文名', type: 'text', required: true },
    { name: 'nameCn', label: '中文名', type: 'text', required: true },
    { name: 'sortIndex', label: '排序', type: 'number', required: true, defaultValue: 0 },
    { name: 'isActived', label: '启用', type: 'bool', defaultValue: true },
    { name: 'remark', label: '备注', type: 'textarea' }
  ]
}

export const serv3Names: Omit<ResourceDef, 'key'> = {
  title: '产品服务',
  path: '/base/serv3-name',
  apiRoot: '/bzss/api',
  columns: [
    { dataIndex: 'code', title: '编码' },
    { dataIndex: 'nameEn', title: '英文名' },
    { dataIndex: 'nameCn', title: '中文名' },
    { dataIndex: 'sortIndex', title: '排序' },
    { dataIndex: 'isSale', title: '销售' },
    { dataIndex: 'isBuy', title: '采购' },
    { dataIndex: 'isActived', title: '启用' },
    { dataIndex: 'remark', title: '备注' }
  ],
  fields: [
    {
      name: 'servKindId',
      label: '业务类型',
      type: 'number',
      control: 'optionType',
      required: true
    },
    { name: 'code', label: '编码', type: 'text', required: true },
    { name: 'nameEn', label: '英文名', type: 'text', required: true },
    { name: 'nameCn', label: '中文名', type: 'text', required: true },
    { name: 'sortIndex', label: '排序', type: 'number', required: true, defaultValue: 0 },
    { name: 'isSale', label: '销售', type: 'bool', defaultValue: false },
    { name: 'isBuy', label: '采购', type: 'bool', defaultValue: false },
    { name: 'isActived', label: '启用', type: 'bool', defaultValue: true },
    { name: 'remark', label: '备注', type: 'textarea' }
  ]
}

function serviceCatalog(title: string, path: string): Omit<ResourceDef, 'key'> {
  return {
    title,
    path,
    apiRoot: '/bzss/api',
    columns: serv3Names.columns.filter((c) => !['isSale', 'isBuy'].includes(c.dataIndex)),
    fields: [
      serv3Names.fields[0],
      ...serv1Kinds.fields.map((field) =>
        field.name === 'sortIndex' ? { ...field, required: false } : field
      )
    ]
  }
}

export const serv2Types = serviceCatalog('业务子类', '/base/serv2-type')
export const serv4Items = serviceCatalog('基础服务', '/base/serv4-item')

export const optionItems: Omit<ResourceDef, 'key'> = {
  title: '选项项目',
  path: '/basc/option-items',
  columns: [
    { dataIndex: 'itemCode', title: '项编码' },
    ...optionNames.map(({ name, label }) => ({ dataIndex: name, title: label })),
    { dataIndex: 'sortIndex', title: '排序' },
    { dataIndex: 'remark', title: '备注' }
  ],
  fields: [
    { name: 'kindId', label: '所属类别', type: 'number', control: 'optionType', required: true },
    { name: 'itemCode', label: '项编码', type: 'text', required: true },
    ...optionNames,
    { name: 'sortIndex', label: '排序', type: 'number', required: true, defaultValue: 0 },
    { name: 'remark', label: '备注', type: 'textarea' }
  ]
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
      { name: 'remark', label: '备注', type: 'textarea' }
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
      { dataIndex: 'email', title: '邮箱' },
      { dataIndex: 'remark', title: '备注' }
    ],
    fields: [
      { name: 'statusI', label: '状态', type: 'number', required: true },
      { name: 'statusS', label: '状态说明', type: 'text', required: true },
      { name: 'cnName', label: '中文名', type: 'text', required: true },
      { name: 'enName', label: '英文名', type: 'text', required: true },
      { name: 'crNumber', label: '注册号', type: 'text', required: true },
      { name: 'legalMan', label: '法人', type: 'text', required: true },
      { name: 'regDate', label: '注册日期', type: 'date', required: true },
      { name: 'countryId', label: '国家', type: 'number', control: 'country', required: true },
      { name: 'cityName', label: '城市', type: 'text', control: 'city', required: true },
      { name: 'address', label: '地址', type: 'text', required: true },
      { name: 'phone', label: '电话', type: 'text', required: true },
      { name: 'email', label: '邮箱', type: 'text', required: true },
      { name: 'remark', label: '备注', type: 'textarea' }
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
      { name: 'remark', label: '备注', type: 'textarea' }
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
      { name: 'remark', label: '备注', type: 'textarea' }
    ]
  },
  {
    key: 'serv4-item-attns',
    title: '产品服务附件',
    path: '/base/serv4-item-attn',
    apiRoot: '/bzss/api',
    columns: [
      { dataIndex: 'fileNameEn', title: '英文名' },
      { dataIndex: 'fileNameCn', title: '中文名' },
      { dataIndex: 'attnType', title: '附件类型' },
      { dataIndex: 'fileType', title: '文件类型' },
      { dataIndex: 'sortIndex', title: '排序' },
      { dataIndex: 'dirtType', title: '收集/存入' },
      { dataIndex: 'neAudit', title: '需要审核' },
      { dataIndex: 'neExtract', title: '提取内容' },
      { dataIndex: 'remark', title: '备注' }
    ],
    fields: [
      {
        name: 'servItemId',
        label: '基础服务',
        type: 'number',
        control: 'optionType',
        required: true
      },
      { name: 'fileNameEn', label: '英文名', type: 'text', required: true },
      { name: 'fileNameCn', label: '中文名', type: 'text', required: true },
      { name: 'attnType', label: '附件类型', type: 'text', required: true },
      { name: 'fileType', label: '文件类型', type: 'text', required: true },
      { name: 'sortIndex', label: '排序', type: 'number', required: true, defaultValue: 0 },
      { name: 'dirtType', label: '收集/存入', type: 'number', required: true },
      { name: 'neAudit', label: '需要审核', type: 'bool', defaultValue: false },
      { name: 'neExtract', label: '提取内容', type: 'bool', defaultValue: false },
      { name: 'remark', label: '备注', type: 'textarea' }
    ]
  },
  {
    key: 'fee-items',
    title: '费用项目',
    path: '/base/fee-item',
    apiRoot: '/bzss/api',
    columns: [
      { dataIndex: 'nameEn', title: '英文名' },
      { dataIndex: 'nameCn', title: '中文名' },
      { dataIndex: 'nameAr', title: '阿文名称' },
      { dataIndex: 'feeUnitId', title: '费用单位' },
      { dataIndex: 'suppType', title: '收费对象' },
      { dataIndex: 'isReimb', title: '实报实销' },
      { dataIndex: 'isSale', title: '销售' },
      { dataIndex: 'isBuy', title: '采购' },
      { dataIndex: 'sortIndex', title: '排序' },
      { dataIndex: 'isActived', title: '启用' },
      { dataIndex: 'remark', title: '备注' }
    ],
    fields: [
      { name: 'nameEn', label: '英文名', type: 'text', required: true },
      { name: 'nameCn', label: '中文名', type: 'text', required: true },
      { name: 'nameAr', label: '阿文名称', type: 'text', required: true, maxLength: 250 },
      { name: 'feeUnitId', label: '费用单位', type: 'number', control: 'lookup', required: true },
      { name: 'suppType', label: '收费对象', type: 'text', control: 'suppType' },
      { name: 'isReimb', label: '实报实销', type: 'bool', defaultValue: false },
      { name: 'isSale', label: '销售', type: 'bool', defaultValue: false },
      { name: 'isBuy', label: '采购', type: 'bool', defaultValue: false },
      {
        name: 'sortIndex',
        label: '排序',
        type: 'number',
        required: true,
        defaultValue: 0,
        integer: true
      },
      { name: 'isActived', label: '启用', type: 'bool', defaultValue: true },
      { name: 'remark', label: '备注', type: 'textarea' }
    ]
  },
  {
    key: 'serv4-item-costs',
    title: '产品服务费用',
    path: '/base/serv4-item-cost',
    apiRoot: '/bzss/api',
    columns: [
      { dataIndex: 'feeItemId', title: '费用项目' },
      { dataIndex: 'sortIndex', title: '排序' },
      { dataIndex: 'payType', title: '缴费类型' },
      { dataIndex: 'isNecessary', title: '是否必缴' },
      { dataIndex: 'remark', title: '备注' }
    ],
    fields: [
      {
        name: 'servItemId',
        label: '基础服务',
        type: 'number',
        control: 'optionType',
        required: true
      },
      { name: 'feeItemId', label: '费用项目', type: 'number', control: 'feeItem', required: true },
      { name: 'sortIndex', label: '排序', type: 'number', required: true, defaultValue: 0 },
      { name: 'payType', label: '缴费类型', type: 'number', required: true },
      { name: 'isNecessary', label: '是否必缴', type: 'bool', defaultValue: false },
      { name: 'remark', label: '备注', type: 'textarea' }
    ]
  },
  {
    key: 'customers',
    title: '客户信息',
    path: '/base/customer',
    apiRoot: '/bzss/api',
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
      { name: 'countryId', label: '国家', type: 'number', control: 'country', required: true },
      { name: 'cityName', label: '城市', type: 'text', control: 'city' },
      { name: 'contact', label: '联系人', type: 'text' },
      { name: 'phone', label: '电话', type: 'text' },
      { name: 'email', label: '邮箱', type: 'text' },
      { name: 'address', label: '地址', type: 'text' },
      { name: 'saleManId', label: '业务员', type: 'number', integer: true },
      { name: 'mercherId', label: '跟单员', type: 'number', integer: true },
      { name: 'isActived', label: '启用', type: 'bool', defaultValue: true },
      { name: 'remark', label: '备注', type: 'textarea' }
    ]
  },
  {
    key: 'customer-receivers',
    title: '客户收货地址',
    path: '/base/cs-receiver',
    apiRoot: '/bzss/api',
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
      { name: 'countryId', label: '国家', type: 'number', control: 'country', required: true },
      { name: 'contact', label: '联系人', type: 'text', required: true },
      { name: 'phone', label: '电话', type: 'text', required: true },
      { name: 'address', label: '地址', type: 'text', required: true },
      { name: 'isActived', label: '启用', type: 'bool' },
      { name: 'remark', label: '备注', type: 'textarea' }
    ]
  },
  {
    key: 'consignees',
    title: '提单收件人',
    path: '/base/consignee',
    apiRoot: '/bzss/api',
    columns: [
      { dataIndex: 'code', title: '编码' },
      { dataIndex: 'nameEn', title: '英文名称' },
      { dataIndex: 'nameLc', title: '本地名称' },
      { dataIndex: 'custRegNo', title: 'CR登记号' },
      { dataIndex: 'custVatNo', title: 'VAT登记号' },
      { dataIndex: 'countryId', title: '国家' },
      { dataIndex: 'contact', title: '联系人' },
      { dataIndex: 'phone', title: '电话' },
      { dataIndex: 'address', title: '地址' },
      { dataIndex: 'isActived', title: '启用' },
      { dataIndex: 'remark', title: '备注' }
    ],
    fields: [
      { name: 'code', label: '编码', type: 'text', required: true },
      { name: 'nameEn', label: '英文名称', type: 'text', required: true },
      { name: 'nameLc', label: '本地名称', type: 'text', required: true },
      { name: 'countryId', label: '国家', type: 'number', control: 'country', required: true },
      { name: 'custRegNo', label: 'CR登记号', type: 'text' },
      { name: 'custVatNo', label: 'VAT登记号', type: 'text' },
      { name: 'contact', label: '联系人', type: 'text' },
      { name: 'phone', label: '电话', type: 'text' },
      { name: 'address', label: '地址', type: 'text' },
      { name: 'isActived', label: '启用', type: 'bool', defaultValue: true },
      { name: 'remark', label: '备注', type: 'textarea' }
    ]
  },
  {
    key: 'suppliers',
    title: '供应商信息',
    path: '/base/supplier',
    apiRoot: '/bzss/api',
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
      { name: 'contact', label: '联系人', type: 'text' },
      { name: 'phone', label: '电话', type: 'text' },
      { name: 'webUrl', label: '网址', type: 'text' },
      { name: 'address', label: '地址', type: 'text' },
      { name: 'isActived', label: '启用', type: 'bool', defaultValue: true },
      { name: 'remark', label: '备注', type: 'textarea' }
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
      { name: 'remark', label: '备注', type: 'textarea' }
    ]
  }
]

export function findResource(key: string | undefined) {
  return resources.find((item) => item.key === key)
}
