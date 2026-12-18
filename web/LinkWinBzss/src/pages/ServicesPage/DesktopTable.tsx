import { Table } from 'antd'
import common from '../ResourcePage.module.css'
import type { CatalogListProps, CatalogRow } from '../ServicesPage'
export default function DesktopTable({
  rows,
  product,
  actions,
  usage,
  serviceStatus,
  empty
}: CatalogListProps) {
  return (
    <Table<CatalogRow>
      rowKey="id"
      className={common.tableCells}
      size="middle"
      pagination={false}
      dataSource={rows}
      locale={{ emptyText: empty }}
      scroll={{ x: product ? 1000 : 800 }}
      columns={[
        { title: '编码', dataIndex: 'code', width: 112, ellipsis: true },
        { title: '中文名', dataIndex: 'nameCn', ellipsis: true },
        { title: '英文名', dataIndex: 'nameEn', ellipsis: true },
        ...(product
          ? [
              {
                title: '用途',
                key: 'usage',
                width: 136,
                render: (_: unknown, row: CatalogRow) => usage(row)
              }
            ]
          : []),
        { title: '排序', dataIndex: 'sortIndex', width: 76 },
        { title: '状态', dataIndex: 'isActived', width: 88, render: serviceStatus },
        { title: '备注', dataIndex: 'remark', ellipsis: true },
        {
          title: '操作',
          key: 'actions',
          fixed: 'right',
          align: 'center',
          width: product ? 166 : 104,
          render: (_, row) => actions(row)
        }
      ]}
    />
  )
}
