import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Empty, Input, Pagination, Popconfirm, Space, Spin, Table, Tooltip, message } from 'antd'
import { DeleteOutlined, EditOutlined, InboxOutlined, PlusOutlined } from '@ant-design/icons'
import { ApiError, api } from '@/api'
import { useCountries } from '@/components/CountrySelect'
import DataListLayout from '@/components/DataListLayout'
import { useTableViewport } from '@/components/useTableViewport'
import type { ResourceDef } from '@/resources'
import { clearSession } from '@/session'
import { ResourceDialog } from './ResourceDialog'
import styles from './ResourcePage.module.css'

export type ResourceRow = { id: number } & Record<string, unknown>
type Page = { total: number; items: ResourceRow[] }

type ExtraColumn = {
  title: string
  width: number
  render: (row: ResourceRow, reload: () => void) => ReactNode
}

export function ResourcePage({ resource, extraColumn }: { resource: ResourceDef; extraColumn?: ExtraColumn }) {
  const navigate = useNavigate()
  const queryButtonRef = useRef<HTMLButtonElement>(null)
  const [draft, setDraft] = useState('')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [loading, setLoading] = useState(false)
  const [rows, setRows] = useState<ResourceRow[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [total, setTotal] = useState(0)
  const [editing, setEditing] = useState<ResourceRow | null | undefined>(undefined)
  const countryField = resource.fields.find((field) => field.control === 'country')
  const countries = useCountries(Boolean(countryField))
  const tableWidth = resource.columns.length * 160 + 112 + (extraColumn?.width ?? 0)
  const { viewportRef, scrollbarRef, scrollWidth, isOverflowing } = useTableViewport(tableWidth, rows)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const query = new URLSearchParams({ page: String(page), size: String(pageSize) })
      if (keyword.trim()) query.set('keyword', keyword.trim())
      const data = await api<Page>(`${resource.apiRoot ?? '/bzss/api'}${resource.path}?${query.toString()}`)
      setRows(data.items ?? [])
      setTotal(data.total ?? 0)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearSession()
        navigate('/login', { replace: true })
        return
      }
      message.error(error instanceof Error ? error.message : '加载失败')
    } finally {
      setLoading(false)
    }
  }, [keyword, navigate, page, pageSize, resource.apiRoot, resource.path])

  useEffect(() => {
    void load()
  }, [load])

  async function remove(row: ResourceRow) {
    try {
      await api(`${resource.apiRoot ?? '/bzss/api'}${resource.path}/${row.id}`, { method: 'DELETE' })
      message.success('删除成功')
      await load()
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除失败')
    }
  }

  const columns = [
    ...resource.columns.map((column) => ({
      dataIndex: column.dataIndex,
      title: column.title,
      width: 160,
      ellipsis: true,
      render: (value: unknown) => {
        if (column.dataIndex !== countryField?.name) return displayValue(resource, column.dataIndex, value)
        if (value == null) return '—'
        if (countries.error) return '加载失败'
        if (!countries.options) return '加载中…'
        const country = countries.options.find((option) => option.value === value)
        return country ? <Tooltip title={country.label}>{country.label}</Tooltip> : '国家不可用'
      }
    })),
    ...(extraColumn
      ? [
          {
            title: extraColumn.title,
            key: 'extra',
            width: extraColumn.width,
            fixed: 'right' as const,
            className: styles.filesColumn,
            render: (_: unknown, row: ResourceRow) => extraColumn.render(row, () => void load())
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
      render: (_: unknown, row: ResourceRow) => (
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
            <Tooltip title="删除">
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
    <section className={styles.page} aria-label={`${resource.title}管理`}>
      <DataListLayout
        loading={loading}
        interactionBlocked={loading}
        focusReturnRef={queryButtonRef}
        tableViewportRef={viewportRef}
        filters={
          <form
            className={styles.searchBar}
            onSubmit={(event) => {
              event.preventDefault()
              setPage(1)
              setKeyword(draft)
            }}
          >
            <Input
              className={styles.keywordInput}
              aria-label="关键字"
              allowClear
              placeholder="请输入关键字"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <div className={styles.searchActions}>
              <Button
                onClick={() => {
                  setDraft('')
                  setPage(1)
                  setKeyword('')
                }}
              >
                重置
              </Button>
              <Button ref={queryButtonRef} type="primary" htmlType="submit">
                查询
              </Button>
            </div>
          </form>
        }
        toolbar={
          <>
            <Button type="primary" icon={<PlusOutlined aria-hidden />} disabled={loading} onClick={() => setEditing(null)}>
              新增
            </Button>
            {countries.error && (
              <Button onClick={countries.retry} title={countries.error}>重新加载国家</Button>
            )}
          </>
        }
        table={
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
              emptyText: (
                <Empty image={<InboxOutlined className={styles.emptyImage} aria-hidden />} description="暂无数据" />
              )
            }}
          />
        }
        horizontalScrollbar={
          <div
            ref={scrollbarRef}
            className={styles.horizontalScroll}
            data-overflow={isOverflowing ? 'true' : 'false'}
            role="region"
            aria-label="表格横向滚动"
            tabIndex={isOverflowing ? 0 : -1}
          >
            <div className={styles.horizontalScrollContent} style={{ width: scrollWidth }} />
          </div>
        }
        pagination={
          total > 0 ? (
            <Pagination
              size="small"
              current={page}
              pageSize={pageSize}
              total={total}
              showSizeChanger
              showQuickJumper
              disabled={loading}
              showTotal={(count, range) => `第 ${range[0]}–${range[1]} 条 / 总共 ${count} 条`}
              onChange={(nextPage, nextSize) => {
                setPageSize(nextSize)
                setPage(nextSize === pageSize ? nextPage : 1)
              }}
            />
          ) : null
        }
        loadingOverlay={
          loading ? (
            <div className={styles.loadingMask} role="status">
              <Spin size="large" />
              <span>正在加载中</span>
            </div>
          ) : null
        }
      />
      <ResourceDialog
        resource={resource}
        editing={editing}
        countries={countries}
        onCancel={() => setEditing(undefined)}
        onSaved={() => {
          setEditing(undefined)
          void load()
        }}
      />
    </section>
  )
}

function displayValue(resource: ResourceDef, name: string, value: unknown) {
  if (typeof value === 'boolean') return value ? '是' : '否'
  const field = resource.fields.find((item) => item.name === name)
  if (field?.type === 'date' && typeof value === 'string') return value.slice(0, 10)
  return value ?? ''
}
