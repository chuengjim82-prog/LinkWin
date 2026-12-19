import useLanguage from '../../i18n/useLanguage'
import { useState, useRef } from 'react'
import { PlusOutlined, SearchOutlined } from '@ant-design/icons'
import ListActions from './ListActions'
import { Button, Empty, Pagination, Spin, Input } from 'antd'
import DataListLayout from '../DataListLayout'
import useMediaQuery from '../useMediaQuery'
import { useTableViewport } from '../../hooks/useTableViewport'
import DesktopTable from './DesktopTable'
import MobileCards from './MobileCards'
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
  const { label: text, base } = useLanguage()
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
  const tableWidth = props.tableWidth
    ? props.tableWidth + (pinId && !existingId ? idWidth : 0)
    : tableColumns.reduce((sum, col) => sum + (col.width ?? 160), actions ? actionWidth : 0)
  const { viewportRef, scrollbarRef, scrollWidth, isOverflowing } = useTableViewport(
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
      controlsClassName={styles.filters}
      filters={
        filters ??
        (onSearch ? (
          <ListSearch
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
        mobile ? (
          <MobileCards {...props} actions={actions} empty={empty} />
        ) : (
          <DesktopTable
            {...props}
            columns={tableColumns}
            actions={actions}
            viewport={viewportRef}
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
            aria-label="表格横向滚动"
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
                ? base === 'ar'
                  ? 'المجموع ' + count
                  : base === 'en'
                    ? count + ' total'
                    : '共 ' + count + ' 条'
                : base === 'ar'
                  ? `${range[0]}–${range[1]} من ${count}`
                  : base === 'en'
                    ? `${range[0]}–${range[1]} of ${count}`
                    : `第 ${range[0]}–${range[1]} 条 / 总共 ${count} 条`
            }
            onChange={(next, size) => page.onChange(size === page.size ? next : 1, size)}
          />
        ) : null)
      }
      loadingOverlay={
        loading ? (
          <div className={styles.loadingMask} role="status" aria-live="polite" tabIndex={-1}>
            <Spin size="large" />
            <span>正在加载中</span>
          </div>
        ) : error ? (
          <div className={styles.failureMask} role="alert">
            <span>{error}</span>
            {retry && <Button onClick={retry}>重新加载</Button>}
          </div>
        ) : null
      }
    />
  )
}

export { ListActions }
function ListSearch({
  onSearch,
  onCreate,
  label,
  queryRef,
  loading,
  createDisabled
}: {
  onSearch: (keyword: string) => void
  onCreate: (() => void) | undefined
  label: string
  queryRef: React.RefObject<HTMLButtonElement | null>
  loading: boolean
  createDisabled: boolean
}) {
  const { label: text, base } = useLanguage()
  const [draft, setDraft] = useState('')
  return (
    <form
      className={styles.search}
      onSubmit={(event) => {
        event.preventDefault()
        if (!loading) onSearch(draft.trim())
      }}
    >
      <Input
        allowClear
        aria-label={label + '关键字'}
        placeholder={base === 'zh' ? (label ? '搜索' + label : '请输入关键字') : text('Search')}
        value={draft}
        onChange={(event) => {
          const next = event.target.value
          setDraft(next)
          if (!next) onSearch('')
        }}
      />
      <Button
        ref={queryRef}
        disabled={loading}
        data-action="query"
        htmlType="submit"
        aria-label={text('Search') + label}
        title={text('Search')}
        icon={<SearchOutlined />}
      />
      {onCreate && (
        <Button
          type="primary"
          data-action="create"
          disabled={createDisabled}
          onClick={onCreate}
          aria-label={label ? text('Create') + label : undefined}
          icon={<PlusOutlined aria-hidden />}
        >
          {text('Create')}
        </Button>
      )}
    </form>
  )
}
