import useLanguage from '../../i18n/useLanguage'
import { useImperativeHandle, useRef, useState } from 'react'
import ColumnSettings from '../ColumnSettings'
import SearchBar from '../SearchBar'
import ListActions from './ListActions'
import { Button, Empty, Pagination, Spin } from 'antd'
import DataListLayout from '../DataListLayout'
import useMediaQuery from '../useMediaQuery'
import { useTableViewport } from '../../hooks/useTableViewport'
import {
  LIST_PAGE_SIZE_OPTIONS,
  readHiddenColumns,
  writeHiddenColumns,
  writePageSize
} from '../../hooks/useListPreferences'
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
  // 通用显示偏好仅影响当前桌面视图，并按资源键持久化到本地存储。移动卡片、行内编辑和自定义导出始终由页面持有完整列。
  const { resourceKey } = props
  const [view, setView] = useState<{ key: string | undefined; hidden: string[] }>(() => ({
    key: resourceKey,
    hidden: readHiddenColumns(resourceKey)
  }))
  const configurable =
    pinId && resourceKey && actions && props.columnSettings !== false
      ? columns.filter((col) => col.key !== 'id' && !col.fixed)
      : []
  const hidden = view.key === resourceKey ? view.hidden : readHiddenColumns(resourceKey)
  const checked = configurable.filter((col) => !hidden.includes(col.key))
  const visible = checked.length ? checked : configurable
  const settings =
    resourceKey && configurable.length > 1 ? (
      <ColumnSettings
        key={resourceKey}
        fields={configurable}
        visible={visible.map((col) => col.key)}
        onChange={(next) => {
          const nextHidden = configurable
            .filter((col) => !next.includes(col.key))
            .map((col) => col.key)
          writeHiddenColumns(resourceKey, nextHidden)
          setView({ key: resourceKey, hidden: nextHidden })
        }}
      />
    ) : null
  const tableColumns: ListColumn<T>[] = pinId
    ? [
        {
          key: 'id',
          title: 'ID',
          fixed: 'left',
          width: idWidth,
          render: existingId?.render ?? ((row) => row.id)
        },
        ...columns.filter(
          (column) => column.key !== 'id' && (!settings || column.fixed || visible.includes(column))
        )
      ]
    : columns
  const columnsWidth =
    props.tableWidth && visible.length === configurable.length
      ? props.tableWidth + (pinId && !existingId ? idWidth : 0)
      : tableColumns.reduce((sum, col) => sum + (col.width ?? 160), actions ? actionWidth : 0)
  const tableWidth = columnsWidth + (props.selectionColumn?.width ?? 0)
  const { viewportRef, scrollbarRef, bodyWidth, scrollWidth, isOverflowing } = useTableViewport(
    mobile ? 0 : tableWidth,
    dataSource
  )
  useImperativeHandle<HTMLDivElement | null, HTMLDivElement | null>(
    tableViewportRef,
    () => viewportRef.current,
    [viewportRef]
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
      controlsClassName={props.controlsClassName}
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
      tableViewportRef={viewportRef}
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
            settings={settings}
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
            pageSizeOptions={[...LIST_PAGE_SIZE_OPTIONS]}
            simple={mobile ? { readOnly: true } : !!page.compact}
            showQuickJumper={!page.compact && !mobile}
            showSizeChanger={!page.compact && !mobile}
            disabled={interactionBlocked}
            showTotal={(count, range) =>
              page.compact || mobile
                ? ui('Table.Total', { count })
                : ui('Table.Range', { start: range[0], end: range[1], count })
            }
            onChange={(next, size) => {
              if (size !== page.size) writePageSize(resourceKey, size)
              page.onChange(size === page.size ? next : 1, size)
            }}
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
