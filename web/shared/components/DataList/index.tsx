import useLanguage from '../../i18n/useLanguage'
import { useRef } from 'react'
import SearchBar from '../SearchBar'
import ListActions from './ListActions'
import { Button, Empty, Pagination, Spin } from 'antd'
import DataListLayout from '../DataListLayout'
import useMediaQuery from '../useMediaQuery'
import { useTableViewport } from '../../hooks/useTableViewport'
import DesktopTable from './DesktopTable'
import MobileCards from './MobileCards'
import MobileFeed from './MobileFeed'
import type { ListColumn, ListProps, ListRow } from './types'
import styles from './index.module.css'

export type { ListProps, ListColumn } from './types'

export default function DataList<T extends ListRow>(props: ListProps<T>) {
  const {
    dataSource,
    columns,
    onEdit,
    onDelete,
    onSearch,
    onCreate,
    searchLabel,
    createDisabled,
    actionWidth = 112,
    tableViewportRef,
    filters,
    toolbar,
    loading = false,
    error,
    retry,
    page,
    summary,
    focusReturnRef,
    interactionBlocked = loading || !!error
  } = props
  const { label: text, ui } = useLanguage()
  const queryRef = useRef<HTMLButtonElement>(null)
  const actions =
    props.actions ??
    (onEdit && onDelete
      ? (row: T, mobile: boolean) => (
          <ListActions
            labels={mobile}
            edit={() => onEdit(row)}
            confirm={{ onConfirm: () => onDelete(row) }}
          />
        )
      : undefined)
  const mobile = useMediaQuery('(max-width: 767px)')
  const feed = mobile && props.mobileFeed
  const pinId = !mobile && !props.tree
  const existingId = columns.find((column) => column.key === 'id')
  const idWidth = existingId?.width ?? 90
  const tableColumns: ListColumn<T>[] = pinId
    ? [
        {
          key: 'id',
          title: 'ID',
          fixed: 'left',
          width: idWidth,
          render: existingId?.render ?? ((row) => row.id)
        },
        ...columns.filter((column) => column.key !== 'id')
      ]
    : columns
  const columnsWidth = props.tableWidth
    ? props.tableWidth + (pinId && !existingId ? idWidth : 0)
    : tableColumns.reduce((sum, col) => sum + (col.width ?? 160), actions ? actionWidth : 0)
  const tableWidth = columnsWidth + (props.selectionColumn?.width ?? 0)
  const { viewportRef, scrollbarRef, bodyWidth, scrollWidth, isOverflowing } = useTableViewport(
    mobile ? 0 : tableWidth,
    dataSource
  )
  const empty =
    loading || error ? null : props.empty === undefined ? (
      <Empty description={text('Empty')} />
    ) : (
      props.empty
    )
  return (
    <DataListLayout
      scrollListOnly={!!feed || !!props.scrollListOnly}
      controlsClassName={styles.filters}
      filters={
        filters ??
        (onSearch ? (
          <SearchBar
            compact
            onSearch={onSearch}
            onCreate={onCreate}
            label={searchLabel ?? ''}
            queryRef={queryRef}
            loading={loading}
            createDisabled={createDisabled ?? interactionBlocked}
          />
        ) : undefined)
      }
      toolbar={toolbar}
      loading={loading}
      interactionBlocked={interactionBlocked}
      focusReturnRef={focusReturnRef ?? queryRef}
      tableViewportRef={(node) => {
        viewportRef.current = node
        if (typeof tableViewportRef === 'function') tableViewportRef(node)
        else if (tableViewportRef) tableViewportRef.current = node
      }}
      table={
        feed ? (
          <MobileFeed
            options={feed}
            viewport={viewportRef}
            count={dataSource.length}
            blocked={interactionBlocked}
          >
            <MobileCards {...props} actions={actions} empty={empty} />
          </MobileFeed>
        ) : mobile ? (
          <MobileCards {...props} actions={actions} empty={empty} />
        ) : (
          <DesktopTable
            {...props}
            columns={tableColumns}
            actions={actions}
            viewport={viewportRef}
            bodyWidth={bodyWidth}
            tableWidth={tableWidth}
            empty={empty}
          />
        )
      }
      horizontalScrollbar={
        !mobile && (
          <div
            ref={scrollbarRef}
            className={styles.horizontalScroll}
            data-overflow={isOverflowing}
            role="region"
            aria-label={ui('Table.Scroll')}
            tabIndex={isOverflowing ? 0 : -1}
          >
            <div className={styles.horizontalScrollContent} style={{ width: scrollWidth }} />
          </div>
        )
      }
      pagination={
        summary ??
        (page && page.total > 0 ? (
          <Pagination
            size="small"
            current={page.current}
            pageSize={page.size}
            total={page.total}
            simple={mobile ? { readOnly: true } : !!page.compact}
            showQuickJumper={!page.compact && !mobile}
            showSizeChanger={!page.compact && !mobile}
            disabled={interactionBlocked}
            showTotal={(count, range) =>
              page.compact || mobile
                ? ui('Table.Total', { count })
                : ui('Table.Range', { start: range[0], end: range[1], count })
            }
            onChange={(next, size) => page.onChange(size === page.size ? next : 1, size)}
          />
        ) : null)
      }
      loadingOverlay={
        loading ? (
          <div className={styles.loadingMask} role="status" aria-live="polite" tabIndex={-1}>
            <Spin size="large" />
            <span>{ui('Message.Loading')}</span>
          </div>
        ) : error ? (
          <div className={styles.failureMask} role="alert">
            <span>{error}</span>
            {retry && <Button onClick={retry}>{ui('Button.Reload')}</Button>}
          </div>
        ) : null
      }
    />
  )
}

export { ListActions }
