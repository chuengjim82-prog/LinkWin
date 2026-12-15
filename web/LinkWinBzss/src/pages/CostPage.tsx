import { useEffectEvent, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Empty, Input, Pagination, Popconfirm, Spin, Table, Tooltip, message } from 'antd'
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined
} from '@ant-design/icons'
import { ApiError, api } from '@/api'
import DataListLayout from '@/components/DataListLayout'
import useMediaQuery from '@/components/useMediaQuery'
import { resources } from '@/resources'
import { ResourceDialog } from './ResourceDialog'
import common from './ResourcePage.module.css'
import styles from './OptionsPage.module.css'

function requireCosts() {
  const resource = resources.find((item) => item.key === 'serv-costs')
  if (!resource) throw new Error('缺少产品服务费用')
  return resource
}

const costs = requireCosts()

type Serv3NameView = {
  id: number
  code: string
  nameEn: string
  nameCn: string
  servKindCode: string
  servKindNameEn: string
  servKindNameCn: string
  remark?: string
  creatorNic?: string
  updaterNic?: string
  deleterNic?: string
}
type ServCost = { id: number; servTypeId: number; feeItemId: number } & Record<string, unknown>
type Page<T> = { items: T[]; total: number }
type Query = { keyword: string; page: number; size: number }
const initialQuery: Query = { keyword: '', page: 1, size: 20 }
const boolColumns = new Set(['isNecessary'])

async function loadTypes(signal: AbortSignal) {
  const types: Serv3NameView[] = []
  for (let page = 1; ; page++) {
    const data = await api<Page<Serv3NameView>>(
      `/bzss/api/base/serv3-name-view?page=${page}&size=200`,
      { signal }
    )
    if (!Number.isSafeInteger(data.total) || data.total < 0 || !Array.isArray(data.items)) {
      throw new Error('服务类型列表格式不正确')
    }
    types.push(...data.items)
    if (types.length >= data.total) {
      if (
        types.length !== data.total ||
        new Set(types.map((type) => type.id)).size !== types.length
      ) {
        throw new Error('服务类型已发生变化，请重新加载')
      }
      return types
    }
    if (!data.items.length) throw new Error('服务类型列表不完整')
  }
}

function filterTypes(types: Serv3NameView[], keyword: string) {
  if (!keyword) return types
  const text = keyword.toLowerCase()
  return types.filter((type) =>
    [
      type.nameCn,
      type.nameEn,
      type.code,
      type.servKindNameCn,
      type.servKindNameEn,
      type.servKindCode,
      type.remark,
      type.creatorNic,
      type.updaterNic,
      type.deleterNic
    ].some((value) => value?.toLowerCase().includes(text))
  )
}

function typeLabel(type: Serv3NameView) {
  return `${type.servKindNameCn} / ${type.nameCn}（${type.code}）`
}

type FeeItem = { id: number; nameCn: string; nameEn: string }

async function loadFeeItems(signal: AbortSignal) {
  const items: FeeItem[] = []
  for (let page = 1; ; page++) {
    const data = await api<Page<FeeItem>>(`/bzss/api/base/fee-item?page=${page}&size=200`, {
      signal
    })
    if (!Number.isSafeInteger(data.total) || data.total < 0 || !Array.isArray(data.items)) {
      throw new Error('费用项目列表格式不正确')
    }
    items.push(...data.items)
    if (items.length >= data.total) return items
    if (!data.items.length) throw new Error('费用项目列表不完整')
  }
}

function feeLabel(item: FeeItem) {
  return item.nameEn ? `${item.nameCn}（${item.nameEn}）` : item.nameCn
}

function Controls({
  title,
  name,
  disabled,
  draft,
  setDraft,
  search,
  create
}: {
  title: string
  name?: string
  disabled: boolean
  draft: string
  setDraft: (value: string) => void
  search: (keyword: string) => void
  create?: () => void
}) {
  return (
    <>
      <div className={styles.heading}>
        <h2>{title}</h2>
        {name && <span title={name}>{name}</span>}
      </div>
      <form
        className={styles.search}
        onSubmit={(event) => {
          event.preventDefault()
          if (!disabled) search(draft.trim())
        }}
      >
        {create && (
          <Button
            type="primary"
            htmlType="button"
            disabled={disabled}
            icon={<PlusOutlined />}
            onClick={create}
            aria-label={`新增${title}`}
          >
            新增
          </Button>
        )}
        <Input
          allowClear
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="请输入关键字"
          aria-label={`${title}关键字`}
          disabled={disabled}
        />
        <div>
          <Button
            disabled={disabled}
            aria-label={`重置${title}`}
            title="重置"
            icon={<ReloadOutlined />}
            onClick={() => {
              setDraft('')
              search('')
            }}
          />
          <Button
            type="primary"
            htmlType="submit"
            disabled={disabled}
            aria-label={`查询${title}`}
            title="查询"
            icon={<SearchOutlined />}
          />
        </div>
      </form>
    </>
  )
}

function Actions({
  row,
  name,
  edit,
  removed
}: {
  row: { id: number }
  name: string
  edit: () => void
  removed: () => void
}) {
  const navigate = useNavigate()
  async function remove() {
    try {
      await api(`${costs.apiRoot ?? '/bzss/api'}${costs.path}/${row.id}`, {
        method: 'DELETE'
      })
      message.success('删除成功')
      removed()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) navigate('/login', { replace: true })
      else message.error(error instanceof Error ? error.message : '删除失败')
    }
  }

  return (
    <div className={styles.actions}>
      <Tooltip title="编辑">
        <Button
          type="text"
          size="small"
          className={common.editButton}
          icon={<EditOutlined />}
          aria-label={`编辑${costs.title} ${name}`}
          onClick={edit}
        />
      </Tooltip>
      <Popconfirm title={`确认删除${costs.title}「${name}」？`} onConfirm={remove}>
        <Button
          type="text"
          size="small"
          danger
          className={common.deleteButton}
          icon={<DeleteOutlined />}
          title="删除"
          aria-label={`删除${costs.title} ${name}`}
        />
      </Popconfirm>
    </div>
  )
}

function Pager({
  query,
  total,
  change,
  compact
}: {
  query: Query
  total: number
  change: (query: Query) => void
  compact: boolean
}) {
  const narrow = useMediaQuery('(max-width: 767px)')
  if (total === 0) return null
  return (
    <Pagination
      size="small"
      current={query.page}
      pageSize={query.size}
      total={total}
      simple={narrow ? { readOnly: true } : compact}
      showSizeChanger={!compact}
      showQuickJumper={!compact}
      showTotal={(count) => `共 ${count} 条`}
      onChange={(page, size) => change({ ...query, page: size === query.size ? page : 1, size })}
    />
  )
}

function Overlay({
  loading,
  error,
  retry
}: {
  loading: boolean
  error: string
  retry: () => void
}) {
  if (loading) {
    return (
      <div className={common.loadingMask} role="status">
        <Spin />
        正在加载
      </div>
    )
  }
  if (!error) return null
  return (
    <div className={common.failureMask} role="alert">
      <span>{error}</span>
      <Button size="small" onClick={retry}>
        重新加载
      </Button>
    </div>
  )
}

export function CostPage() {
  const navigate = useNavigate()
  const [types, setTypes] = useState<Serv3NameView[]>([])
  const [query, setQuery] = useState(initialQuery)
  const [draft, setDraft] = useState('')
  const [selectedId, setSelectedId] = useState<number>()
  const [reload, setReload] = useState<{ target?: number }>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const viewport = useRef<HTMLDivElement>(null)
  const filtered = filterTypes(types, query.keyword)
  const visible = filtered.slice((query.page - 1) * query.size, query.page * query.size)
  const selected = visible.find((type) => type.id === selectedId) ?? visible[0]

  function changePage(next: Query, rows = types, target?: number) {
    let matches = filterTypes(rows, next.keyword)
    if (target !== undefined) {
      if (!matches.some((type) => type.id === target)) {
        matches = rows
        next = { ...next, keyword: '' }
        setDraft('')
      }
      const index = matches.findIndex((type) => type.id === target)
      if (index >= 0) next = { ...next, page: Math.floor(index / next.size) + 1 }
      else message.warning('目标服务类型已不可用，请刷新后重试')
    }
    const page = Math.min(next.page, Math.max(1, Math.ceil(matches.length / next.size)))
    const current = matches.slice((page - 1) * next.size, page * next.size)
    const preferred = target ?? selected?.id
    setQuery({ ...next, page })
    setSelectedId(current.find((type) => type.id === preferred)?.id ?? current[0]?.id)
  }

  const applyRows = useEffectEvent((rows: typeof types) => changePage(query, rows, reload.target))

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setLoading(true)
    setError('')
    loadTypes(signal)
      .then((rows) => {
        if (signal.aborted) return
        setTypes(rows)
        applyRows(rows)
      })
      .catch((reason) => {
        if (signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401)
          navigate('/login', { replace: true })
        else setError(reason instanceof Error ? reason.message : '服务类型加载失败')
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [reload, navigate])

  useEffect(() => {
    viewport.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [selected?.id, query, loading])

  const blocked = loading || !!error
  return (
    <section className={styles.page} aria-label="产品服务费用">
      <section className={styles.types} aria-label="服务类型">
        <DataListLayout
          loading={loading}
          interactionBlocked={blocked}
          tableViewportRef={viewport}
          filters={
            <Controls
              title="服务类型"
              disabled={blocked}
              draft={draft}
              setDraft={setDraft}
              search={(keyword) => changePage({ ...query, keyword, page: 1 })}
            />
          }
          table={
            visible.length
              ? visible.map((type) => (
                  <div
                    key={type.id}
                    className={styles.typeRow}
                    data-selected={selected?.id === type.id}
                  >
                    <button
                      type="button"
                      className={styles.typeButton}
                      aria-pressed={selected?.id === type.id}
                      onClick={() => setSelectedId(type.id)}
                      title={typeLabel(type)}
                    >
                      <strong>{type.nameCn}</strong>
                      <span>
                        {type.servKindNameCn} · {type.code}
                      </span>
                    </button>
                  </div>
                ))
              : !blocked && (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={query.keyword ? '未找到匹配的服务类型' : '暂无服务类型'}
                  />
                )
          }
          pagination={<Pager query={query} total={filtered.length} change={changePage} compact />}
          loadingOverlay={
            <Overlay loading={loading} error={error} retry={() => setReload({ ...reload })} />
          }
        />
      </section>
      <CostPanel
        key={selected?.id}
        type={selected}
        types={types}
        blocked={blocked}
        locate={(target) => changePage(query, types, target)}
      />
    </section>
  )
}

function CostPanel({
  type,
  types,
  blocked,
  locate
}: {
  type?: Serv3NameView
  types: Serv3NameView[]
  blocked: boolean
  locate: (id: number) => void
}) {
  const navigate = useNavigate()
  const compact = useMediaQuery('(max-width: 1280px)')
  const narrow = useMediaQuery('(max-width: 900px)')
  const typeId = type?.id
  const [query, setQuery] = useState(initialQuery)
  const [draft, setDraft] = useState('')
  const [data, setData] = useState<Page<ServCost>>({ items: [], total: 0 })
  const [editing, setEditing] = useState<ServCost | null>()
  const [feeItems, setFeeItems] = useState<FeeItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const viewport = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const controller = new AbortController()
    loadFeeItems(controller.signal)
      .then((rows) => {
        if (!controller.signal.aborted) setFeeItems(rows)
      })
      .catch((reason) => {
        if (controller.signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401)
          navigate('/login', { replace: true })
        else message.error(reason instanceof Error ? reason.message : '费用项目加载失败')
      })
    return () => controller.abort()
  }, [navigate])

  function feeName(id: number) {
    const item = feeItems.find((row) => row.id === id)
    return item ? feeLabel(item) : String(id)
  }

  useEffect(() => {
    if (typeId === undefined) return
    const controller = new AbortController()
    const { signal } = controller
    const params = new URLSearchParams({
      servTypeId: String(typeId),
      page: String(query.page),
      size: String(query.size)
    })
    if (query.keyword) params.set('keyword', query.keyword)
    setLoading(true)
    setError('')
    api<Page<ServCost>>(`${costs.apiRoot ?? '/bzss/api'}${costs.path}?${params}`, {
      signal
    })
      .then((page) => {
        if (signal.aborted) return
        if (page.items.some((item) => item.servTypeId !== typeId)) {
          throw new Error('费用所属服务类型不匹配，请检查服务端筛选')
        }
        const last = Math.max(1, Math.ceil(page.total / query.size))
        if (query.page > last) {
          setQuery({ ...query, page: last })
          return
        }
        setData(page)
        viewport.current?.scrollTo(0, 0)
      })
      .catch((reason) => {
        if (signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401)
          navigate('/login', { replace: true })
        else setError(reason instanceof Error ? reason.message : '费用加载失败')
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [typeId, query, navigate])

  const fields = narrow
    ? costs.columns.toSorted(
        (a, b) => Number(b.dataIndex === 'feeItemId') - Number(a.dataIndex === 'feeItemId')
      )
    : costs.columns
  const columns = [
    ...fields.map((column) => ({
      ...column,
      ellipsis: true,
      width: boolColumns.has(column.dataIndex) || column.dataIndex === 'sortIndex' ? 88 : 144,
      render: (value: unknown) =>
        column.dataIndex === 'feeItemId' && typeof value === 'number'
          ? feeName(value)
          : boolColumns.has(column.dataIndex)
            ? value
              ? '是'
              : '否'
            : typeof value === 'string' || typeof value === 'number'
              ? value
              : ''
    })),
    {
      title: '操作',
      key: 'actions',
      width: 88,
      fixed: narrow ? undefined : ('right' as const),
      align: 'center' as const,
      className: narrow ? undefined : common.actionColumn,
      render: (_: unknown, row: ServCost) => (
        <Actions
          row={row}
          name={feeName(row.feeItemId)}
          edit={() => setEditing(row)}
          removed={() => setQuery((current) => ({ ...current }))}
        />
      )
    }
  ]

  return (
    <section className={styles.items} aria-label="费用">
      <DataListLayout
        loading={loading}
        interactionBlocked={blocked || loading || !!error}
        tableViewportRef={viewport}
        filters={
          <Controls
            title="费用"
            name={type?.nameCn}
            disabled={!type || blocked || loading}
            draft={draft}
            setDraft={setDraft}
            search={(keyword) => setQuery({ ...query, keyword, page: 1 })}
            create={() => setEditing(null)}
          />
        }
        table={
          type ? (
            <Table<ServCost>
              className={common.resultTable}
              rowKey="id"
              tableLayout="fixed"
              size="middle"
              columns={columns}
              dataSource={data.items}
              pagination={false}
              scroll={{ x: 980 }}
              locale={{
                emptyText: (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={query.keyword ? '未找到匹配的费用' : '该服务类型暂无费用'}
                  />
                )
              }}
            />
          ) : (
            !blocked && (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="请先选择服务类型" />
            )
          )
        }
        pagination={<Pager query={query} total={data.total} change={setQuery} compact={compact} />}
        loadingOverlay={
          <Overlay loading={loading} error={error} retry={() => setQuery({ ...query })} />
        }
      />
      {editing !== undefined && (
        <ResourceDialog
          resource={costs}
          editing={editing}
          defaults={{ servTypeId: typeId }}
          typeOptions={types.map((row) => ({ value: row.id, label: typeLabel(row) }))}
          feeItemOptions={feeItems.map((row) => ({ value: row.id, label: feeLabel(row) }))}
          onCancel={() => setEditing(undefined)}
          onSaved={(_, body) => {
            setEditing(undefined)
            if (typeof body.servTypeId === 'number' && body.servTypeId !== typeId)
              locate(body.servTypeId)
            else if (editing) setQuery({ ...query })
            else {
              setDraft('')
              setQuery({ ...query, keyword: '', page: 1 })
            }
          }}
        />
      )}
    </section>
  )
}
