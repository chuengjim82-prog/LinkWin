import { Tag } from 'antd'
import type { Feature } from './index'
export const widths = { names: 300, crudCode: 160 }

export function cell(row: Feature, field: string) {
  const item = row.endpoint
  if (!item) return undefined
  switch (field) {
    case 'id':
      return item.id
    case 'names':
      return (
        <span title={row.crudName}>
          <Tag color="blue">{item.method}</Tag>
          {item.apiPath}
        </span>
      )
    case 'crudType':
      return 'API'
    case 'crudCode':
      return item.action
    case 'dataInfoId':
    case 'sortIndex':
      return '—'
    default:
      return undefined
  }
}
