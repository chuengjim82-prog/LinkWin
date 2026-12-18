import { Actions } from '../CatalogControls'
import styles from '../ResourcePage.module.css'
import { Button, Table, Tooltip, Space, Popconfirm } from 'antd'
import { DeleteOutlined, EditOutlined } from '@ant-design/icons'
import type { ResourceRow, ResourceListProps, ExtraColumn, CardHeader } from '../ResourcePage'
type Props = ResourceListProps & {
  header: CardHeader | undefined
  extraColumn: ExtraColumn | undefined
  fieldWidth: (field: string) => number
  tableWidth: number
  selectedId: number | null
  setSelectedId: (id: number) => void
  syncPage: () => void
  remove: (row: ResourceRow) => Promise<void>
}
export default function DesktopTable({
  resource,
  rows,
  nameFields,
  renderValue,
  empty,
  setEditing,
  afterDelete,
  header,
  extraColumn,
  fieldWidth,
  tableWidth,
  selectedId,
  setSelectedId,
  syncPage,
  remove
}: Props) {
  const columns = [
    ...resource.columns.map((column) => ({
      dataIndex: column.dataIndex,
      title: column.title,
      width: fieldWidth(column.dataIndex),
      ellipsis: true,
      render: (value: unknown) => renderValue(column.dataIndex, value)
    })),
    ...(extraColumn
      ? [
          {
            title: extraColumn.title,
            key: 'extra',
            width: extraColumn.width,
            fixed: 'right' as const,
            className: styles.filesColumn,
            render: (_: unknown, row: ResourceRow) => extraColumn.render(row, () => syncPage())
          }
        ]
      : []),
    {
      title: '操作',
      key: 'actions',
      width: 112,
      fixed: 'right' as const,
      align: 'center' as const,
      className: styles.actionColumn,
      render: (_: unknown, row: ResourceRow) =>
        header ? (
          <Actions
            resource={resource}
            row={row}
            name={String(row[nameFields[0]] || '')}
            edit={() => setEditing(row)}
            removed={afterDelete}
          />
        ) : (
          <Space size={4}>
            <Tooltip title="编辑">
              <Button
                type="text"
                size="small"
                className={styles.editButton}
                icon={<EditOutlined />}
                aria-label="编辑"
                onClick={() => setEditing(row)}
              />
            </Tooltip>
            <Popconfirm title="确认删除？" onConfirm={() => remove(row)}>
              <Tooltip title="删除" placement="left">
                <Button
                  type="text"
                  size="small"
                  className={styles.deleteButton}
                  icon={<DeleteOutlined />}
                  aria-label="删除"
                  danger
                />
              </Tooltip>
            </Popconfirm>
          </Space>
        )
    }
  ]

  return (
    <Table<ResourceRow>
      className={styles.resultTable}
      tableLayout="fixed"
      rowKey="id"
      size="middle"
      columns={columns}
      dataSource={rows}
      rowClassName={(row) => (row.id === selectedId ? (styles.selectedRow ?? '') : '')}
      onRow={(row) => ({
        onClick: () => setSelectedId(row.id),
        'aria-selected': row.id === selectedId
      })}
      pagination={false}
      scroll={{ x: tableWidth }}
      locale={{
        emptyText: empty
      }}
    />
  )
}
