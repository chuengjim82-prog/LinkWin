import { useEffectEvent, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Button,
  Modal,
  Alert,
  Segmented,
  Select,
  Empty,
  Input,
  Pagination,
  Popconfirm,
  Spin,
  Table,
  Tooltip,
  message
} from 'antd'
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined
} from '@ant-design/icons'
import { ApiError, api } from '@/api'
import { loadAll } from '@/api/loadAll'
import DataListLayout from '@/components/DataListLayout'
import useMediaQuery from '@/components/useMediaQuery'
import { serv1Kinds, serv2Types, serv3Names, serv4Items, type ResourceFormDef } from '@/resources'
import { ResourceDialog } from './ResourceDialog'
import common from './ResourcePage.module.css'
import styles from './OptionsPage.module.css'

type Serv1Kind = {
  id: number
  code: string
  nameEn: string
  nameCn: string
  remark?: string
  creatorNic?: string
  updaterNic?: string
  deleterNic?: string
}
type CatalogRow = {
  id: number
  servKindId: number
  code: string
  nameCn: string
} & Record<string, unknown>
type Page<T> = { items: T[]; total: number }
type Query = { keyword: string; page: number; size: number }
const initialQuery: Query = { keyword: '', page: 1, size: 20 }
const boolColumns = new Set(['isSale', 'isBuy', 'isActived'])

async function loadKinds(signal: AbortSignal) {
  const kinds: Serv1Kind[] = []
  for (let page = 1; ; page++) {
    const data = await api<Page<Serv1Kind>>(
      `${serv1Kinds.apiRoot}${serv1Kinds.path}?page=${page}&size=200`,
      { signal }
    )
    if (!Number.isSafeInteger(data.total) || data.total < 0 || !Array.isArray(data.items)) {
      throw new Error('业务类型列表格式不正确')
    }
    kinds.push(...data.items)
    if (kinds.length >= data.total) {
      if (
        kinds.length !== data.total ||
        new Set(kinds.map((kind) => kind.id)).size !== kinds.length
      ) {
        throw new Error('业务类型已发生变化，请重新加载')
      }
      return kinds
    }
    if (!data.items.length) throw new Error('业务类型列表不完整')
  }
}

function filterKinds(kinds: Serv1Kind[], keyword: string) {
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
  selector,
  title,
  name,
  disabled,
  draft,
  setDraft,
  search,
  create
}: {
  selector?: React.ReactNode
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
        {selector ?? <h2>{title}</h2>}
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

const catalogs = [serv2Types, serv3Names, serv4Items]

export function ServicesPage() {
  const [resource, setResource] = useState(serv3Names)
  const navigate = useNavigate()
  const [kinds, setKinds] = useState<Serv1Kind[]>([])
  const [query, setQuery] = useState(initialQuery)
  const [draft, setDraft] = useState('')
  const [selectedId, setSelectedId] = useState<number>()
  const [editing, setEditing] = useState<Serv1Kind | null>()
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
        else setError(reason instanceof Error ? reason.message : '业务类型加载失败')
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
      <section className={styles.types} aria-label="业务类型">
        <DataListLayout
          loading={loading}
          interactionBlocked={blocked}
          tableViewportRef={viewport}
          filters={
            <Controls
              title={serv1Kinds.title}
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
                      resource={serv1Kinds}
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
                    description={query.keyword ? '未找到匹配的类别' : '暂无业务类型'}
                  />
                )
          }
          pagination={<Pager query={query} total={filtered.length} change={changePage} compact />}
          loadingOverlay={
            <Overlay loading={loading} error={error} retry={() => setReload({ ...reload })} />
          }
        />
        <ResourceDialog
          resource={serv1Kinds}
          editing={editing}
          onCancel={() => setEditing(undefined)}
          onSaved={(id) => {
            setReload({ target: editing ? selected?.id : id })
            setEditing(undefined)
          }}
        />
      </section>
      <TypePanel
        key={resource.path + selected?.id}
        resource={resource}
        selectResource={setResource}
        kind={selected}
        kinds={kinds}
        blocked={blocked}
        locate={(target) => changePage(query, kinds, target)}
      />
    </section>
  )
}

function TypePanel({
  resource,
  selectResource,
  kind,
  kinds,
  blocked,
  locate
}: {
  resource: typeof serv3Names
  selectResource: (resource: typeof serv3Names) => void
  kind?: Serv1Kind
  kinds: Serv1Kind[]
  blocked: boolean
  locate: (id: number) => void
}) {
  const navigate = useNavigate()
  const compact = useMediaQuery('(max-width: 1280px)')
  const narrow = useMediaQuery('(max-width: 900px)')
  const small = useMediaQuery('(max-width: 540px)')
  const catalogOptions = catalogs.map((c) => ({ label: c.title, value: c.path }))
  const changeCatalog = (path: string) => selectResource(catalogs.find((c) => c.path === path)!)
  const [product, setProduct] = useState<CatalogRow>()
  const servKindId = kind?.id
  const [query, setQuery] = useState(initialQuery)
  const [draft, setDraft] = useState('')
  const [data, setData] = useState<Page<CatalogRow>>({ items: [], total: 0 })
  const [editing, setEditing] = useState<CatalogRow | null>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const viewport = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (servKindId === undefined) return
    const controller = new AbortController()
    const { signal } = controller
    const params = new URLSearchParams({
      servKindId: String(servKindId),
      page: String(query.page),
      size: String(query.size)
    })
    if (query.keyword) params.set('keyword', query.keyword)
    setLoading(true)
    setError('')
    api<Page<CatalogRow>>(`${resource.apiRoot}${resource.path}?${params}`, {
      signal
    })
      .then((page) => {
        if (signal.aborted) return
        if (page.items.some((item) => item.servKindId !== servKindId))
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
        else setError(reason instanceof Error ? reason.message : '列表加载失败')
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [servKindId, query, navigate, resource])

  const fields = narrow
    ? resource.columns.toSorted(
        (a, b) => Number(b.dataIndex === 'nameCn') - Number(a.dataIndex === 'nameCn')
      )
    : resource.columns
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
      width: resource === serv3Names ? 142 : 88,
      fixed: narrow ? undefined : ('right' as const),
      align: 'center' as const,
      className: narrow ? undefined : common.actionColumn,
      render: (_: unknown, row: CatalogRow) => (
        <div className={styles.actions}>
          {resource === serv3Names && (
            <Button size="small" type="link" onClick={() => setProduct(row)}>
              组成
            </Button>
          )}
          <Actions
            resource={resource}
            row={row}
            name={row.nameCn}
            edit={() => setEditing(row)}
            removed={() => setQuery((current) => ({ ...current }))}
          />
        </div>
      )
    }
  ]

  return (
    <section className={styles.items} aria-label={resource.title}>
      <DataListLayout
        loading={loading}
        interactionBlocked={blocked || loading || !!error}
        tableViewportRef={viewport}
        filters={
          <Controls
            title={resource.title}
            selector={
              small ? (
                <Select
                  aria-label="服务分类"
                  value={resource.path}
                  options={catalogOptions}
                  onChange={changeCatalog}
                />
              ) : (
                <Segmented
                  value={resource.path}
                  options={catalogOptions}
                  onChange={changeCatalog}
                />
              )
            }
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
            <Table<CatalogRow>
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
                    description={query.keyword ? '未找到匹配的记录' : '暂无' + resource.title}
                  />
                )
              }}
            />
          ) : (
            !blocked && (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="请先选择业务类型" />
            )
          )
        }
        pagination={<Pager query={query} total={data.total} change={setQuery} compact={compact} />}
        loadingOverlay={
          <Overlay loading={loading} error={error} retry={() => setQuery({ ...query })} />
        }
      />
      {product && <Composition product={product} close={() => setProduct(undefined)} />}
      {editing !== undefined && (
        <ResourceDialog
          resource={resource}
          editing={editing}
          defaults={{ servKindId }}
          typeOptions={kinds.map((row) => ({
            value: row.id,
            label: `${row.nameCn}（${row.code}）`
          }))}
          onCancel={() => setEditing(undefined)}
          onSaved={(_, body) => {
            setEditing(undefined)
            if (typeof body.servKindId === 'number' && body.servKindId !== servKindId)
              locate(body.servKindId)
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

const composition: ResourceFormDef = {
  title: '产品服务组成',
  path: '/base/services',
  fields: [
    {
      name: 'servItemId',
      label: '基础服务',
      control: 'optionType',
      type: 'number',
      required: true
    },
    { name: 'sortIndex', label: '执行顺序', type: 'number', required: true },
    { name: 'isActived', label: '启用', type: 'bool', defaultValue: true },
    { name: 'remark', label: '备注', type: 'textarea' }
  ]
}
type Part = {
  id: number
  servNameId: number
  servItemId: number
  servItemNameCn: string
  sortIndex: number | null
  isActived: boolean
} & Record<string, unknown>

function Composition({ product, close }: { product: CatalogRow; close: () => void }) {
  const navigate = useNavigate()
  const [rows, setRows] = useState<Part[]>([])
  const [items, setItems] = useState<CatalogRow[]>([])
  const [editing, setEditing] = useState<Part | null>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const refresh = () => setVersion((v) => v + 1)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setLoading(true)
    setError('')
    Promise.all([
      loadAll<Part>('/bzss/api/base/services-view', { servNameId: String(product.id) }, signal),
      loadAll<CatalogRow>(
        '/bzss/api/base/serv4-item',
        { servKindId: String(product.servKindId) },
        signal
      )
    ])
      .then(([parts, options]) => {
        if (signal.aborted) return
        if (
          parts.some((r) => r.servNameId !== product.id) ||
          options.some((i) => i.servKindId !== product.servKindId)
        )
          throw new Error('服务归属不匹配，请刷新后重试')
        setRows(parts)
        setItems(options)
      })
      .catch((e) => {
        if (signal.aborted) return
        if (e instanceof ApiError && e.status === 401) navigate('/login', { replace: true })
        else setError(e instanceof Error ? e.message : '加载失败')
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [product, navigate, version])
  const options = items
    .filter(
      (i) =>
        i.id === editing?.servItemId ||
        (i.isActived && !rows.some((r) => r.isActived && r.servItemId === i.id))
    )
    .map((i) => ({ value: i.id, label: i.nameCn + '（' + i.code + '）' }))
  return (
    <Modal
      title={product.nameCn + ' · 产品服务组成'}
      open
      width={720}
      footer={null}
      onCancel={close}
    >
      {error ? (
        <Alert type="error" title={error} action={<Button onClick={refresh}>重试</Button>} />
      ) : (
        <>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            disabled={loading || !options.length}
            onClick={() => setEditing(null)}
          >
            新增组成
          </Button>
          {!loading && !options.length && <p>暂无可添加项，请先维护同一业务类型下的基础服务。</p>}
          <Table<Part>
            loading={loading}
            rowKey="id"
            dataSource={rows}
            pagination={false}
            scroll={{ x: 520, y: 360 }}
            size="small"
            columns={[
              { title: '执行顺序', dataIndex: 'sortIndex', width: 90 },
              { title: '基础服务', dataIndex: 'servItemNameCn' },
              {
                title: '启用',
                dataIndex: 'isActived',
                width: 60,
                render: (v) => (v ? '是' : '否')
              },
              { title: '备注', dataIndex: 'remark', ellipsis: true },
              {
                title: '操作',
                width: 90,
                render: (_, row) => (
                  <Actions
                    row={row}
                    resource={composition}
                    name={row.servItemNameCn}
                    edit={() => setEditing(row)}
                    removed={refresh}
                  />
                )
              }
            ]}
          />
        </>
      )}
      {editing !== undefined && (
        <ResourceDialog
          resource={composition}
          editing={editing}
          fixedValues={{ servNameId: product.id }}
          defaults={{ sortIndex: rows.reduce((max, r) => Math.max(max, r.sortIndex ?? 0), 0) + 1 }}
          typeOptions={options}
          onCancel={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined)
            refresh()
          }}
        />
      )}
    </Modal>
  )
}
