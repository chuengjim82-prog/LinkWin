export type FieldType = 'text' | 'textarea' | 'number' | 'bool' | 'date'

export type FieldDef = {
  name: string
  label: string
  type: FieldType
  required?: boolean
  maxLength?: number
  integer?: boolean
  control?:
    | 'multiLang'
    | 'country'
    | 'city'
    | 'optionType'
    | 'suppType'
    | 'suppTypes'
    | 'feeItem'
    | 'serviceStatus'
    | 'lookup'
  options?: {
    value: number | string
    label: string
    searchText?: string
    disabled?: boolean
    servKindId?: number
  }[]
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

export const serv1Kinds: ResourceFormDef = {
  title: '业务类型',
  path: '/base/serv1-kind',
  apiRoot: '/bzss/api',
  fields: [
    { name: 'code', label: '编码', type: 'text', required: true },
    { name: 'names', label: '名称', type: 'text', control: 'multiLang', required: true },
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
    { dataIndex: 'names', title: '名称' },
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
    { name: 'names', label: '名称', type: 'text', control: 'multiLang', required: true },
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

const subtypeCatalog = serviceCatalog('业务子类', '/base/serv2-type')
export const serv2Types: typeof subtypeCatalog = {
  ...subtypeCatalog,
  columns: [
    ...subtypeCatalog.columns.slice(0, 2),
    { dataIndex: 'detailType', title: '订单明细类型' },
    ...subtypeCatalog.columns.slice(2)
  ],
  fields: [
    ...subtypeCatalog.fields.slice(0, 3),
    {
      name: 'detailType',
      label: '订单明细类型',
      type: 'number',
      control: 'lookup',
      required: true
    },
    ...subtypeCatalog.fields.slice(3)
  ]
}
export const serv4Items = serviceCatalog('基础服务', '/base/serv4-item')

export const resources: ResourceDef[] = [
  {
    key: 'currency',
    title: '币种',
    path: '/basc/currency',
    apiRoot: '/base/api',
    columns: [
      { dataIndex: 'code', title: '代码' },
      { dataIndex: 'names', title: '名称' },
      { dataIndex: 'symbol', title: '符号' },
      { dataIndex: 'remark', title: '备注' }
    ],
    fields: [
      { name: 'code', label: '代码', type: 'text', required: true, maxLength: 50 },
      { name: 'names', label: '名称', type: 'text', control: 'multiLang', required: true },
      { name: 'symbol', label: '符号', type: 'text', required: true, maxLength: 1 },
      { name: 'remark', label: '备注', type: 'textarea', maxLength: 255 }
    ]
  },
  {
    key: 'company',
    title: '公司主体',
    path: '/basc/company',
    apiRoot: '/base/api',
    columns: [
      { dataIndex: 'code', title: '主体编码' },
      { dataIndex: 'nameLc', title: '公司名称' },
      { dataIndex: 'nameEn', title: '英文名称' },
      { dataIndex: 'crNumber', title: '登记证编号' },
      { dataIndex: 'legalName', title: '法人姓名' },
      { dataIndex: 'countryId', title: '注册国家' },
      { dataIndex: 'regDate', title: '注册日期' },
      { dataIndex: 'expDate', title: '有效期至' },
      { dataIndex: 'isActived', title: '启用' },
      { dataIndex: 'remark', title: '备注' }
    ],
    fields: [
      { name: 'code', label: '主体编码', type: 'text', required: true, maxLength: 50 },
      { name: 'nameLc', label: '公司名称', type: 'text', required: true, maxLength: 100 },
      { name: 'nameEn', label: '英文名称', type: 'text', required: true, maxLength: 100 },
      { name: 'crNumber', label: '登记证编号', type: 'text', required: true, maxLength: 100 },
      { name: 'legalName', label: '法人姓名', type: 'text', required: true, maxLength: 50 },
      { name: 'countryId', label: '注册国家', type: 'number', control: 'country', required: true },
      { name: 'regDate', label: '注册日期', type: 'date' },
      { name: 'expDate', label: '有效期至', type: 'date', required: true },
      { name: 'isActived', label: '启用', type: 'bool', defaultValue: true },
      { name: 'remark', label: '备注', type: 'textarea', maxLength: 255 }
    ]
  },
  {
    key: 'country',
    title: '国家信息',
    path: '/basc/country',
    apiRoot: '/base/api',
    columns: [
      { dataIndex: 'code2', title: '二字码' },
      { dataIndex: 'code3', title: '三字码' },
      { dataIndex: 'names', title: '名称' },
      { dataIndex: 'sortIndex', title: '排序' },
      { dataIndex: 'remark', title: '备注' }
    ],
    fields: [
      { name: 'code2', label: '二字码', type: 'text', maxLength: 50, required: true },
      { name: 'code3', label: '三字码', type: 'text', maxLength: 50, required: true },
      { name: 'names', label: '名称', type: 'text', control: 'multiLang', required: true },
      {
        name: 'sortIndex',
        label: '排序',
        type: 'number',
        integer: true,
        required: true,
        defaultValue: 0
      },
      { name: 'remark', label: '备注', type: 'textarea', maxLength: 255 }
    ]
  },
  {
    key: 'city',
    title: '城市信息',
    path: '/basc/city',
    apiRoot: '/base/api',
    columns: [
      { dataIndex: 'names', title: '名称' },
      { dataIndex: 'countryId', title: '国家' },
      { dataIndex: 'remark', title: '备注' }
    ],
    fields: [
      { name: 'names', label: '名称', type: 'text', control: 'multiLang', required: true },
      { name: 'countryId', label: '国家', type: 'number', control: 'country', required: true },
      { name: 'remark', label: '备注', type: 'textarea', maxLength: 255 }
    ]
  },
  {
    key: 'serv4-item-attns',
    title: '产品服务附件',
    path: '/base/serv4-item-attn',
    apiRoot: '/bzss/api',
    columns: [
      { dataIndex: 'attnType', title: '附件类型' },
      { dataIndex: 'names', title: '附件名称' },
      { dataIndex: 'fileType', title: '文件类型' },
      { dataIndex: 'servTypeId', title: '业务子类' },
      { dataIndex: 'servStatusId', title: '上传状态' },
      { dataIndex: 'sortIndex', title: '排序' },
      { dataIndex: 'isNeedful', title: '是否必须' },
      { dataIndex: 'neAudit', title: '需要审核' },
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
      {
        name: 'servTypeId',
        label: '业务子类',
        type: 'number',
        control: 'lookup',
        required: true
      },
      { name: 'servAttnId', label: '业务附件', type: 'number', control: 'lookup', required: true },
      { name: 'servStatusId', label: '上传状态', type: 'number', control: 'serviceStatus' },
      { name: 'sortIndex', label: '排序', type: 'number', required: true, defaultValue: 0 },
      { name: 'isNeedful', label: '是否必须', type: 'bool', defaultValue: true },
      { name: 'neAudit', label: '需要审核', type: 'bool', defaultValue: false },
      { name: 'remark', label: '备注', type: 'textarea', maxLength: 255 }
    ]
  },
  {
    key: 'fee-items',
    title: '收支项目',
    path: '/finis/fee-item',
    apiRoot: '/bzss/api',
    columns: [
      { dataIndex: 'names', title: '项目名称' },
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
      { name: 'names', label: '项目名称', type: 'text', control: 'multiLang', required: true },
      { name: 'feeUnitId', label: '费用单位', type: 'number', control: 'lookup', required: true },
      { name: 'suppType', label: '收费对象', type: 'text', control: 'suppType' },
      {
        name: 'sortIndex',
        label: '排序',
        type: 'number',
        required: true,
        defaultValue: 0,
        integer: true
      },
      { name: 'isReimb', label: '实报实销', type: 'bool', defaultValue: false },
      { name: 'isSale', label: '销售', type: 'bool', defaultValue: false },
      { name: 'isBuy', label: '采购', type: 'bool', defaultValue: false },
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
      { dataIndex: 'feeItemId', title: '收支项目' },
      { dataIndex: 'sortIndex', title: '排序' },
      { dataIndex: 'payType', title: '缴费类型' },
      { dataIndex: 'servStatusId', title: '缴费业务状态' },
      { dataIndex: 'isRequired', title: '是否必缴' },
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
      { name: 'feeItemId', label: '收支项目', type: 'number', control: 'feeItem', required: true },
      { name: 'payType', label: '缴费类型', type: 'number', control: 'lookup', required: true },
      { name: 'servStatusId', label: '缴费业务状态', type: 'number', control: 'serviceStatus' },
      { name: 'isRequired', label: '是否必缴', type: 'bool', defaultValue: false },
      { name: 'sortIndex', label: '排序', type: 'number', required: true, defaultValue: 0 },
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
      { name: 'address', label: '地址', type: 'textarea', maxLength: 255 },
      { name: 'isActived', label: '启用', type: 'bool', defaultValue: true },
      { name: 'remark', label: '备注', type: 'textarea' }
    ]
  }
]

export function findResource(key: string | undefined) {
  return resources.find((item) => item.key === key)
}
