import { useListScroll } from '../../hooks/ListHistory'
import useLanguage from '../../i18n/useLanguage'
import { useImperativeHandle, useRef, useState } from 'react'
import {
  readColumnLayout,
  writeColumnLayout,
  type ColumnLayout
} from '../../hooks/listPreferencesStore'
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
  writeHiddenColumns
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
  function readView() {
    return {
      key: resourceKey,
      hidden: readHiddenColumns(resourceKey),
      layout: readColumnLayout(resourceKey)
    }
  }
  const [saved, setView] = useState(readView)
  const view = saved.key === resourceKey ? saved : readView()
  if (saved.key !== resourceKey) setView(view)
  const [preview, setPreview] = useState<{ resource: string; key: string; width: number }>()
  const { hidden, layout } = view
  const available =
    pinId && resourceKey && actions && props.columnSettings !== false
      ? columns.filter((col) => col.key !== 'id' && !col.fixed)
      : []
  const ranks = new Map(layout.order.map((key, i) => [key, i]))
  const configurable = available
    .slice()
    .sort((a, b) => (ranks.get(a.key) ?? Infinity) - (ranks.get(b.key) ?? Infinity))
  function updateLayout(next: ColumnLayout) {
    if (!resourceKey) return
    writeColumnLayout(resourceKey, next)
    setView({ ...view, layout: next })
  }
  function resizeColumn(key: string, width: number | undefined, commit: boolean) {
    if (!resourceKey) return
    setPreview(!commit && width !== undefined ? { resource: resourceKey, key, width } : undefined)
    if (!commit) return
    const widths = { ...layout.widths }
    if (width === undefined) delete widths[key]
    else widths[key] = width
    updateLayout({ ...layout, widths })
  }
  const checked = configurable.filter((col) => !hidden.includes(col.key))
  const visible = checked.length ? checked : configurable
  const settings =
    resourceKey && configurable.length > 1 ? (
      <ColumnSettings
        key={resourceKey}
        fields={configurable}
        layout={{
          customized: layout.order.length > 0 || Object.keys(layout.widths).length > 0,
          move: (from, to) => {
            if (from === to) return
            const order = configurable.map((col) => col.key)
            const index = order.indexOf(to)
            if (index < 0 || !order.includes(from)) return
            order.splice(order.indexOf(from), 1)
            order.splice(index, 0, from)
            updateLayout({ ...layout, order })
          },
          reset: () => {
            writeHiddenColumns(resourceKey, [])
            writeColumnLayout(resourceKey, { order: [], widths: {} })
            setView({ key: resourceKey, hidden: [], layout: { order: [], widths: {} } })
          }
        }}
        visible={visible.map((col) => col.key)}
        onChange={(next) => {
          const nextHidden = configurable
            .filter((col) => !next.includes(col.key))
            .map((col) => col.key)
          writeHiddenColumns(resourceKey, nextHidden)
          setView({ ...view, hidden: nextHidden })
        }}
      />
    ) : null
  const widths =
    preview && preview.resource === resourceKey
      ? { ...layout.widths, [preview.key]: preview.width }
      : layout.widths
  const manual = !!settings && visible.some((col) => Object.hasOwn(widths, col.key))
  const ordered = configurable.values()
  const tableColumns: ListColumn<T>[] = pinId
    ? [
        {
          key: 'id',
          title: 'ID',
          fixed: 'left',
          width: idWidth,
          render: existingId?.render ?? ((row) => row.id)
        },
        ...columns
          .filter((col) => col.key !== 'id')
          .map((col) => {
            if (!settings || col.fixed) return col
            const next = ordered.next().value ?? col
            return next
          })
          .filter((col) => !settings || col.fixed || visible.includes(col))
          .map((col) =>
            manual && !col.fixed && Object.hasOwn(widths, col.key)
              ? { ...col, width: widths[col.key] }
              : col
          )
      ]
    : columns
  const columnsWidth =
    !manual && props.tableWidth && visible.length === configurable.length
      ? props.tableWidth + (pinId && !existingId ? idWidth : 0)
      : tableColumns.reduce((sum, col) => sum + (col.width ?? 160), actions ? actionWidth : 0)
  const tableWidth = columnsWidth + (props.selectionColumn?.width ?? 0)
  const { viewportRef, scrollbarRef, bodyWidth, scrollWidth, isOverflowing } = useTableViewport(
    mobile ? 0 : tableWidth,
    dataSource
  )
  // 用户指定过宽度的列不再参与剩余空间分配。固定列保持原始宽度。
  const flexible = manual
    ? tableColumns.filter((col) => !col.fixed && !Object.hasOwn(widths, col.key))
    : []
  const baseWidth = flexible.reduce((sum, col) => sum + (col.width ?? 160), 0)
  const extra = Math.max(0, bodyWidth - tableWidth)
  const fitted =
    manual && extra > 0
      ? tableColumns.map((col) => {
          const width = col.width ?? 160
          return {
            ...col,
            width: baseWidth && flexible.includes(col) ? width + (extra * width) / baseWidth : width
          }
        })
      : tableColumns
  useListScroll(viewportRef, resourceKey, !loading && !error, mobile)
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
            defaultKeyword={props.defaultKeyword}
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
            columns={fitted}
            settings={settings}
            resizeColumn={settings ? resizeColumn : undefined}
            {...(manual ? { fixedActionWidth: false } : {})}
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
            onChange={(next, size) => page.onChange(size === page.size ? next : 1, size)}
          />
        ) : null)
      }
      loadingOverlay={
        loading ? (
          <div
            className={styles.loadingMask}
            data-refresh={!!dataSource.length}
            role="status"
            aria-live="polite"
            tabIndex={-1}
          >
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
