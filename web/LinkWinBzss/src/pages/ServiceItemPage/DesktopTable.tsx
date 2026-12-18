import { Table, Tag } from 'antd'
import common from '../ResourcePage.module.css'
import type { ServiceRow, ServiceListProps } from '../ServiceItemPage'
import type { ResourceDef } from '@/resources'
export default function DesktopTable<T extends ServiceRow>({
  rows,
  actions,
  name,
  empty,
  resource
}: ServiceListProps<T> & { resource: ResourceDef }) {
  const widths: Record<string, number> = {
    fileNameCn: 160,
    fileNameEn: 160,
    feeItemId: 240,
    sortIndex: 76,
    remark: 180
  }
  const columns = resource.columns.map(({ dataIndex, title }) => ({
    dataIndex,
    title,
    width: widths[dataIndex] ?? 110,
    ellipsis: true,
    render: (value: unknown, row: T) => {
      if (dataIndex === 'feeItemId') return name(row)
      if (dataIndex === 'isNecessary')
        return <Tag color={value ? 'blue' : undefined}>{value ? '必缴' : '非必缴'}</Tag>
      if (typeof value === 'boolean') return value ? '是' : '否'
      return String(value ?? '—')
    }
  }))
  return (
    <Table<T>
      rowKey="id"
      className={common.tableCells}
      size="middle"
      pagination={false}
      dataSource={rows}
      scroll={{ x: columns.reduce((sum, col) => sum + col.width, 104) }}
      locale={{ emptyText: empty }}
      columns={[
        ...columns,
        {
          title: '操作',
          key: 'actions',
          fixed: 'right',
          align: 'center',
          width: 104,
          render: (_, row) => actions(row)
        }
      ]}
    />
  )
}
