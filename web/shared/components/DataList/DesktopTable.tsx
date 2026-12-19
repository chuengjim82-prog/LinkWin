import useLanguage from '../../i18n/useLanguage'
import { Table } from 'antd'
import type { TableColumnsType } from 'antd'
import type { ListProps, ListRow } from './types'
import styles from './index.module.css'

export default function DesktopTable<T extends ListRow>({
  dataSource,
  columns,
  actions,
  actionWidth = 112,
  tableWidth,
  tree,
  selectedId,
  onSelect,
  empty,
  stickyHeader,
  viewport
}: ListProps<T> & { viewport: React.RefObject<HTMLDivElement | null> }) {
  const { label } = useLanguage()
  const fields: TableColumnsType<T> = columns.map(({ key, title, width, fixed, render }) => ({
    key,
    title,
    ellipsis: true,
    ...(width ? { width } : {}),
    ...(fixed ? { fixed } : {}),
    render: (_, row) => render(row)
  }))
  if (actions)
    fields.push({
      key: 'actions',
      title: label('Actions'),
      fixed: 'right',
      width: actionWidth,
      align: 'center',
      className: styles.actionColumn ?? '',
      render: (_, row) => <div className={styles.actions}>{actions(row, false)}</div>
    })
  return (
    <Table<T>
      className={styles.table ?? ''}
      rowKey="id"
      size="middle"
      tableLayout="fixed"
      dataSource={dataSource}
      columns={fields}
      pagination={false}
      scroll={{ x: tableWidth ?? 'max-content' }}
      sticky={
        !!stickyHeader && {
          offsetHeader: 0,
          getContainer: () => viewport.current ?? window
        }
      }
      rowClassName={(row) => (row.id === selectedId ? (styles.selectedRow ?? '') : '')}
      onRow={(row) =>
        onSelect
          ? {
              onClick: () => onSelect(row.id),
              'aria-selected': row.id === selectedId
            }
          : {}
      }
      {...(tree
        ? {
            expandable: {
              expandedRowKeys: tree.expanded,
              onExpandedRowsChange: (keys) => tree.expand([...keys]),
              indentSize: 20
            }
          }
        : {})}
      locale={{ emptyText: empty }}
    />
  )
}
