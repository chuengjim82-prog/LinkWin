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
import { servKinds, servTypes, type ResourceFormDef } from '@/resources'
import { ResourceDialog } from './ResourceDialog'
import common from './ResourcePage.module.css'
import styles from './OptionsPage.module.css'

type ServKind = {
  id: number
  code: string
  nameEn: string
  nameCn: string
  remark?: string
  creatorNic?: string
  updaterNic?: string
  deleterNic?: string
}
type ServType = {
  id: number
  kindId: number
  code: string
  nameCn: string
} & Record<string, unknown>
type Page<T> = { items: T[]; total: number }
type Query = { keyword: string; page: number; size: number }
const initialQuery: Query = { keyword: '', page: 1, size: 20 }
const boolColumns = new Set(['isSale', 'isBuy', 'isActived'])

async function loadKinds(signal: AbortSignal) {
  const kinds: ServKind[] = []
  for (let page = 1; ; page++) {
    const data = await api<Page<ServKind>>(
      `${servKinds.apiRoot}${servKinds.path}?page=${page}&size=200`,
      { signal }
    )
    if (!Number.isSafeInteger(data.total) || data.total < 0 || !Array.isArray(data.items)) {
      throw new Error('业务类别列表格式不正确')
    }
    kinds.push(...data.items)
    if (kinds.length >= data.total) {
      if (
        kinds.length !== data.total ||
        new Set(kinds.map((kind) => kind.id)).size !== kinds.length
      ) {
        throw new Error('业务类别已发生变化，请重新加载')
      }
      return kinds
    }
    if (!data.items.length) throw new Error('业务类别列表不完整')
  }
}

function filterKinds(kinds: ServKind[], keyword: string) {
  if (!keyword) return kinds
  const text = keyword.toLowerCase()
  return kinds.filter((kind) =>
    [
      kind.nameCn,
      kind.nameEn,
      kind.code,
      kind.remark,
      kind.creatorNic,
      kind.updaterNic,
      kind.deleterNic
    ].some((value) => value?.toLowerCase().includes(text))
  )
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
  create: () => void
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
  resource,
  row,
  name,
  edit,
  removed
}: {
  resource: ResourceFormDef
  row: { id: number }
  name: string
  edit: () => void
  removed: () => void
}) {
  const navigate = useNavigate()
  async function remove() {
    try {
      await api(`${resource.apiRoot ?? '/bzss/api'}${resource.path}/${row.id}`, {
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
          aria-label={`编辑${resource.title} ${name}`}
          onClick={edit}
        />
      </Tooltip>
      <Popconfirm title={`确认删除${resource.title}「${name}」？`} onConfirm={remove}>
        <Button
          type="text"
          size="small"
          danger
          className={common.deleteButton}
          icon={<DeleteOutlined />}
          title="删除"
          aria-label={`删除${resource.title} ${name}`}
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
  if (loading)
    return (
      <div className={common.loadingMask} role="status">
        <Spin />
        正在加载
      </div>
    )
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

export function ServicesPage() {
  const navigate = useNavigate()
  const [kinds, setKinds] = useState<ServKind[]>([])
  const [query, setQuery] = useState(initialQuery)
  const [draft, setDraft] = useState('')
  const [selectedId, setSelectedId] = useState<number>()
  const [editing, setEditing] = useState<ServKind | null>()
  const [reload, setReload] = useState<{ target?: number }>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const viewport = useRef<HTMLDivElement>(null)
  const filtered = filterKinds(kinds, query.keyword)
  const visible = filtered.slice((query.page - 1) * query.size, query.page * query.size)
  const selected = visible.find((kind) => kind.id === selectedId) ?? visible[0]

  function changePage(next: Query, rows = kinds, target?: number) {
    let matches = filterKinds(rows, next.keyword)
    if (target !== undefined) {
      if (!matches.some((kind) => kind.id === target)) {
        matches = rows
        next = { ...next, keyword: '' }
        setDraft('')
      }
      const index = matches.findIndex((kind) => kind.id === target)
      if (index >= 0) next = { ...next, page: Math.floor(index / next.size) + 1 }
      else message.warning('目标类别已不可用，请刷新后重试')
    }
    const page = Math.min(next.page, Math.max(1, Math.ceil(matches.length / next.size)))
    const current = matches.slice((page - 1) * next.size, page * next.size)
    const preferred = target ?? selected?.id
    setQuery({ ...next, page })
    setSelectedId(current.find((kind) => kind.id === preferred)?.id ?? current[0]?.id)
  }

  const applyRows = useEffectEvent((rows: typeof kinds) => changePage(query, rows, reload.target))

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setLoading(true)
    setError('')
    loadKinds(signal)
      .then((rows) => {
        if (signal.aborted) return
        setKinds(rows)
        applyRows(rows)
      })
      .catch((reason) => {
        if (signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401)
          navigate('/login', { replace: true })
        else setError(reason instanceof Error ? reason.message : '业务类别加载失败')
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
    <section className={styles.page} aria-label="产品服务">
      <section className={styles.types} aria-label="业务类别">
        <DataListLayout
          loading={loading}
          interactionBlocked={blocked}
          tableViewportRef={viewport}
          filters={
            <Controls
              title={servKinds.title}
              disabled={blocked}
              draft={draft}
              setDraft={setDraft}
              search={(keyword) => changePage({ ...query, keyword, page: 1 })}
              create={() => setEditing(null)}
            />
          }
          table={
            visible.length
              ? visible.map((kind) => (
                  <div
                    key={kind.id}
                    className={styles.typeRow}
                    data-selected={selected?.id === kind.id}
                  >
                    <button
                      type="button"
                      className={styles.typeButton}
                      aria-pressed={selected?.id === kind.id}
                      onClick={() => setSelectedId(kind.id)}
                      title={`${kind.nameCn}（${kind.code}）`}
                    >
                      <strong>{kind.nameCn}</strong>
                      <span>{kind.code}</span>
                    </button>
                    <Actions
                      resource={servKinds}
                      row={kind}
                      name={kind.nameCn}
                      edit={() => setEditing(kind)}
                      removed={() => setReload({})}
                    />
                  </div>
                ))
              : !blocked && (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={query.keyword ? '未找到匹配的类别' : '暂无业务类别'}
                  />
                )
          }
          pagination={<Pager query={query} total={filtered.length} change={changePage} compact />}
          loadingOverlay={
            <Overlay loading={loading} error={error} retry={() => setReload({ ...reload })} />
          }
        />
        <ResourceDialog
          resource={servKinds}
          editing={editing}
          onCancel={() => setEditing(undefined)}
          onSaved={(id) => {
            setReload({ target: editing ? selected?.id : id })
            setEditing(undefined)
          }}
        />
      </section>
      <TypePanel
        key={selected?.id}
        kind={selected}
        kinds={kinds}
        blocked={blocked}
        locate={(target) => changePage(query, kinds, target)}
      />
    </section>
  )
}

function TypePanel({
  kind,
  kinds,
  blocked,
  locate
}: {
  kind?: ServKind
  kinds: ServKind[]
  blocked: boolean
  locate: (id: number) => void
}) {
  const navigate = useNavigate()
  const compact = useMediaQuery('(max-width: 1280px)')
  const narrow = useMediaQuery('(max-width: 900px)')
  const kindId = kind?.id
  const [query, setQuery] = useState(initialQuery)
  const [draft, setDraft] = useState('')
  const [data, setData] = useState<Page<ServType>>({ items: [], total: 0 })
  const [editing, setEditing] = useState<ServType | null>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const viewport = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (kindId === undefined) return
    const controller = new AbortController()
    const { signal } = controller
    const params = new URLSearchParams({
      kindId: String(kindId),
      page: String(query.page),
      size: String(query.size)
    })
    if (query.keyword) params.set('keyword', query.keyword)
    setLoading(true)
    setError('')
    api<Page<ServType>>(`${servTypes.apiRoot}${servTypes.path}?${params}`, {
      signal
    })
      .then((page) => {
        if (signal.aborted) return
        if (page.items.some((item) => item.kindId !== kindId))
          throw new Error('服务类型所属类别不匹配，请检查服务端筛选')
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
        else setError(reason instanceof Error ? reason.message : '服务类型加载失败')
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [kindId, query, navigate])

  const fields = narrow
    ? servTypes.columns.toSorted(
        (a, b) => Number(b.dataIndex === 'nameCn') - Number(a.dataIndex === 'nameCn')
      )
    : servTypes.columns
  const columns = [
    ...fields.map((column) => ({
      ...column,
      ellipsis: true,
      width: boolColumns.has(column.dataIndex) || column.dataIndex === 'sortIndex' ? 72 : 144,
      render: (value: unknown) =>
        boolColumns.has(column.dataIndex)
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
      render: (_: unknown, row: ServType) => (
        <Actions
          resource={servTypes}
          row={row}
          name={row.nameCn}
          edit={() => setEditing(row)}
          removed={() => setQuery((current) => ({ ...current }))}
        />
      )
    }
  ]

  return (
    <section className={styles.items} aria-label="服务类型">
      <DataListLayout
        loading={loading}
        interactionBlocked={blocked || loading || !!error}
        tableViewportRef={viewport}
        filters={
          <Controls
            title={servTypes.title}
            name={kind?.nameCn}
            disabled={!kind || blocked || loading}
            draft={draft}
            setDraft={setDraft}
            search={(keyword) => setQuery({ ...query, keyword, page: 1 })}
            create={() => setEditing(null)}
          />
        }
        table={
          kind ? (
            <Table<ServType>
              className={common.resultTable}
              rowKey="id"
              tableLayout="fixed"
              size="middle"
              columns={columns}
              dataSource={data.items}
              pagination={false}
              scroll={{ x: 900 }}
              locale={{
                emptyText: (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={query.keyword ? '未找到匹配的服务类型' : '该类别暂无服务类型'}
                  />
                )
              }}
            />
          ) : (
            !blocked && (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="请先选择业务类别" />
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
          resource={servTypes}
          editing={editing}
          defaults={{ kindId }}
          typeOptions={kinds.map((row) => ({
            value: row.id,
            label: `${row.nameCn}（${row.code}）`
          }))}
          onCancel={() => setEditing(undefined)}
          onSaved={(_, body) => {
            setEditing(undefined)
            if (typeof body.kindId === 'number' && body.kindId !== kindId) locate(body.kindId)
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
