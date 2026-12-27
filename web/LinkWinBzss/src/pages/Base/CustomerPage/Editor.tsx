import { businessRoot } from '@/api/Common/Paths'
import type { ResourceDef } from '@/resources'
export const customerDefinition: ResourceDef = {
  key: 'customers',
  title: '客户信息',
  path: '/base/customer',
  apiRoot: businessRoot,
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
}
