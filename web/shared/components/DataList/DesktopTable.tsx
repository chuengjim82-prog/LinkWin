import { useContext } from 'react'
import { CellCopyEnabled } from '../../store/cellCopy'
import CellTools from './CellTools'
import ResizeHandle from './ResizeHandle'
import useLanguage from '../../i18n/useLanguage'
import { Table } from 'antd'
import type { TableColumnsType } from 'antd'
import type { ListProps, ListRow } from './types'
import styles from './index.module.css'

export default function DesktopTable<T extends ListRow>({
  dataSource,
  columns,
  selectionColumn,
  actions,
  actionHeaderExtra,
  actionWidth = 112,
  fixedActionWidth,
  tableWidth,
  bodyWidth,
  tree,
  selectedId,
  onSelect,
  empty,
  stickyHeader,
  viewport,
  settings,
  resizeColumn
}: ListProps<T> & {
  settings: React.ReactNode
  resizeColumn: ((key: string, width: number | undefined, commit: boolean) => void) | undefined
  bodyWidth: number
  viewport: React.RefObject<HTMLDivElement | null>
}) {
  const { label } = useLanguage()
  const copyEnabled = useContext(CellCopyEnabled)
  // 宽屏下按比例分配操作列以外的空间，避免浏览器将操作列一起拉宽。
  const reserved = actionWidth + (selectionColumn?.width ?? 0)
  const flexible =
    fixedActionWidth && actions && tableWidth && tableWidth > reserved ? tableWidth - reserved : 0
  // col 的混合百分比 calc 在固定布局下可能被忽略，改用实际可用宽度分配像素。
  const scale = flexible ? Math.max(1, (bodyWidth - reserved) / flexible) : 1
  const fields: TableColumnsType<T> = columns.map(
    ({ key, title, width, fixed, align, render }) => ({
      key,
      title:
        resizeColumn && !fixed ? (
          <>
            {title}
            <ResizeHandle
              title={title}
              width={width ?? 160}
              resize={(next, commit) => resizeColumn(key, next, commit)}
            />
          </>
        ) : (
          title
        ),
      ...(resizeColumn && !fixed ? { onHeaderCell: () => ({ 'aria-label': title, title }) } : {}),
      ellipsis: { showTitle: false },
      ...(copyEnabled
        ? { onCell: () => ({ className: styles.copyCell ?? '', tabIndex: -1 }) }
        : {}),
      ...(key === 'id' && !tree ? { className: styles.identifier ?? '' } : {}),
      ...(align ? { align } : {}),
      ...(width ? { width: width * scale } : {}),
      ...(fixed ? { fixed } : {}),
      render: (_, row) => render(row)
    })
  )
  if (selectionColumn)
    fields.unshift({
      key: 'selection',
      title: selectionColumn.header,
      width: selectionColumn.width,
      fixed: 'left',
      align: 'center',
      render: (_, row) => selectionColumn.render(row)
    })
  if (actions)
    fields.push({
      key: 'actions',
      title:
        settings || actionHeaderExtra ? (
          <span className={styles.actionHeading}>
            {label('Actions')}
            {settings}
            {actionHeaderExtra}
          </span>
        ) : (
          label('Actions')
        ),
      fixed: 'right',
      width: actionWidth,
      align: 'center',
      className: styles.actionColumn ?? '',
      render: (_, row) => <div className={styles.actions}>{actions(row, false)}</div>
    })
  return (
    <>
      {copyEnabled && <CellTools viewport={viewport} />}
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
                ...(tree.expandColumnKey && {
                  expandIconColumnIndex: Math.max(
                    0,
                    fields.findIndex((field) => field.key === tree.expandColumnKey)
                  )
                }),
                onExpandedRowsChange: (keys) => tree.expand([...keys]),
                indentSize: 20
              }
            }
          : {})}
        locale={{ emptyText: empty }}
      />
    </>
  )
}
