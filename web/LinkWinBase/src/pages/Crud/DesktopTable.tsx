import type { ListProps } from './ResourceCrudPage'
import type { TreeRow } from './tree'
import styles from './Crud.module.css'
import { Table } from 'antd'
export default function DesktopTable<E>({
  rows,
  fields,
  actions,
  selectedId,
  setSelectedId,
  expanded,
  expand,
  empty,
  tree,
  actionWidth,
  tableWidth,
  viewportRef
}: ListProps<E> & {
  tree: boolean
  actionWidth: number
  tableWidth: number
  viewportRef: React.RefObject<HTMLDivElement | null>
}) {
  return (
    <Table<TreeRow<E>>
      className={styles.resultTable ?? ''}
      tableLayout="fixed"
      rowKey="id"
      size="medium"
      columns={[
        ...fields.map(({ key, title, width, render }) => ({
          key,
          title,
          width,
          ellipsis: true,
          render: (_: unknown, node: TreeRow<E>) => render(node)
        })),
        {
          title: '操作',
          key: 'actions',
          width: actionWidth,
          fixed: 'right',
          align: 'center',
          className: styles.actionColumn ?? '',
          render: (_, node) => actions(node)
        }
      ]}
      dataSource={rows}
      rowClassName={(row) => (row.id === selectedId ? (styles.selectedRow ?? '') : '')}
      onRow={(row) => ({
        onClick: () => setSelectedId(row.id),
        'aria-selected': row.id === selectedId
      })}
      {...(tree
        ? {
            expandable: {
              expandedRowKeys: expanded,
              onExpandedRowsChange: (keys) => expand([...keys]),
              indentSize: 20
            }
          }
        : {})}
      pagination={false}
      scroll={{ x: tableWidth }}
      sticky={{ offsetHeader: 0, getContainer: () => viewportRef.current ?? window }}
      locale={{ emptyText: empty }}
    />
  )
}
