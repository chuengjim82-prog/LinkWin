import DesktopTable from './ServiceItemPage/DesktopTable'
import MobileCards from './ServiceItemPage/MobileCards'
import { servicePageAfterSave } from './serviceList'
import { loadServiceCatalog, typeLabel, type ServiceItem } from './serviceItemCatalog'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Empty, Input, message } from 'antd'
import { PlusOutlined, SearchOutlined } from '@ant-design/icons'
import { ApiError, api } from '@/api'
import DataListLayout from '@/components/DataListLayout'
import type { ResourceDef } from '@/resources'
import { Actions, Pager, Overlay, CatalogEditor } from './CatalogControls'
import { ServiceTabs } from './ServiceTabs'
import useEditorDrawer from '@shared/components/useEditorDrawer'
import guide from './ServicesPage.module.css'
import styles from './ServiceItemPage.module.css'

export type ServiceRow = { id: number; servItemId: number } & Record<string, unknown>
export type ServiceListProps<T extends ServiceRow> = {
  rows: T[]
  name: (row: T) => string
  actions: (row: T) => React.ReactNode
  empty: React.ReactNode
}
type Props<T extends ServiceRow> = {
  label: string
  resource: ResourceDef
  listPath?: string
  feeItemOptions?: { value: number; label: string }[]
  name: (row: T) => string
  details: (row: T) => React.ReactNode
  savedRow: (
    id: number,
    body: Parameters<React.ComponentProps<typeof CatalogEditor>['onSaved']>[1],
    editing: T | null
  ) => T | undefined
}
type Page<T> = { items: T[]; total: number }
type Query = { keyword: string; page: number; size: number }
const initialQuery: Query = { keyword: '', page: 1, size: 20 }

export function ServiceItemPage<T extends ServiceRow>(props: Props<T>) {
  const navigate = useNavigate()
  const [catalog, setCatalog] = useState<Awaited<ReturnType<typeof loadServiceCatalog>>>()
  const [kindId, setKindId] = useState<number>()
  const [selectedId, setSelectedId] = useState<number>()
  const [version, setVersion] = useState(0)
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    loadServiceCatalog(signal)
      .then((rows) => {
        if (!signal.aborted) setCatalog(rows)
      })
      .catch((reason) => {
        if (signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401)
          navigate('/login', { replace: true })
        else setError(reason instanceof Error ? reason.message : '基础服务加载失败')
      })
    return () => controller.abort()
  }, [version, navigate])
  if (!catalog)
    return (
      <div className={styles.status}>
        <Overlay
          loading={!error}
          error={error}
          retry={() => {
            setError('')
            setVersion(version + 1)
          }}
        />
      </div>
    )
  const { kinds, types } = catalog
  const activeKind = kindId ?? kinds[0]?.id
  const items = types.filter((item) => item.servKindId === activeKind)
  const selected = items.find((item) => item.id === selectedId) ?? items[0]
  return (
    <section className={guide.catalog} aria-label={props.resource.title}>
      {kinds.length > 0 && (
        <div className={guide.switcher + ' ' + styles.tabs}>
          <ServiceTabs
            label="业务类型"
            panel="service-item-services"
            kinds={kinds}
            selectedId={activeKind}
            select={setKindId}
          />
          <div
            id="service-item-services"
            role="tabpanel"
            aria-labelledby={'service-item-services-tab-' + activeKind}
            className={styles.services}
          >
            {selected ? (
              <ServiceTabs
                label="基础服务"
                panel="service-item-list"
                kinds={items}
                selectedId={selected.id}
                select={setSelectedId}
              />
            ) : (
              <span>暂无基础服务</span>
            )}
          </div>
        </div>
      )}
      {selected ? (
        <ServicePanel
          {...props}
          key={selected.id}
          type={selected}
          types={types}
          locate={(id) => {
            const target = types.find((item) => item.id === id)
            if (!target) {
              message.warning('目标基础服务已不可用，请刷新后重试')
              return
            }
            setKindId(target.servKindId)
            setSelectedId(id)
          }}
        />
      ) : (
        <Empty
          className={styles.empty}
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={kinds.length ? '当前业务类型暂无基础服务' : '暂无业务类型'}
        />
      )}
    </section>
  )
}

function ServicePanel<T extends ServiceRow>({
  label,
  resource,
  listPath = resource.path,
  feeItemOptions,
  name,
  details,
  savedRow,
  type,
  types,
  locate
}: Props<T> & {
  type: ServiceItem
  types: ServiceItem[]
  locate: (id: number) => void
}) {
  const navigate = useNavigate()
  const desktop = useEditorDrawer()
  const itemId = type.id
  const [{ query, background }, setRequest] = useState({ query: initialQuery, background: false })
  const setQuery = (next: Query) => setRequest({ query: next, background: false })
  const syncPage = () => setRequest({ query: { ...query }, background: true })
  const [draft, setDraft] = useState('')
  const [data, setData] = useState<Page<T>>({ items: [], total: 0 })
  const [editing, setEditing] = useState<T | null>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const viewport = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const params = new URLSearchParams({
      servItemId: String(itemId),
      page: String(query.page),
      size: String(query.size)
    })
    if (query.keyword) params.set('keyword', query.keyword)
    setLoading(true)
    setError('')
    api<Page<T>>(`${resource.apiRoot ?? '/bzss/api'}${listPath}?${params}`, {
      signal
    })
      .then((page) => {
        if (signal.aborted) return
        if (page.items.some((item) => item.servItemId !== itemId)) {
          throw new Error(label + '所属基础服务不匹配，请检查服务端筛选')
        }
        const last = Math.max(1, Math.ceil(page.total / query.size))
        if (query.page > last) {
          setQuery({ ...query, page: last })
          return
        }
        setData(page)
        if (!background) viewport.current?.scrollTo(0, 0)
      })
      .catch((reason) => {
        if (signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401)
          navigate('/login', { replace: true })
        else setError(reason instanceof Error ? reason.message : label + '加载失败')
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [itemId, query, navigate, background, label, resource.apiRoot, listPath])

  const busy = loading && !background
  const empty = !busy && !error && (
    <Empty
      className={styles.empty}
      image={Empty.PRESENTED_IMAGE_SIMPLE}
      description={query.keyword ? '未找到匹配的' + label : '该基础服务暂无' + label}
    />
  )
  function actions(row: T) {
    return (
      <Actions
        labels={!desktop}
        resource={resource}
        row={row}
        name={name(row)}
        edit={() => setEditing(row)}
        removed={syncPage}
      />
    )
  }
  const listProps = { rows: data.items, actions, empty, name }
  return (
    <section
      id="service-item-list"
      role="tabpanel"
      aria-labelledby={'service-item-list-tab-' + itemId}
      className={guide.detail + ' ' + styles.panel}
    >
      <DataListLayout
        loading={busy}
        interactionBlocked={busy || !!error}
        tableViewportRef={viewport}
        filters={
          <form
            className={guide.search}
            onSubmit={(event) => {
              event.preventDefault()
              setQuery({ ...query, keyword: draft.trim(), page: 1 })
            }}
          >
            <Input
              allowClear
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onClear={() => setQuery({ ...query, keyword: '', page: 1 })}
              placeholder={'搜索' + label}
              aria-label={label + '关键字'}
            />
            <Button
              htmlType="submit"
              disabled={busy}
              icon={<SearchOutlined />}
              aria-label={'查询' + label}
              title="查询"
            />
            <Button
              type="primary"
              data-action="create"
              disabled={loading || !!error}
              icon={<PlusOutlined />}
              onClick={() => setEditing(null)}
              aria-label={'新增' + label}
            >
              新增
            </Button>
          </form>
        }
        table={
          desktop ? (
            <DesktopTable {...listProps} resource={resource} />
          ) : (
            <MobileCards {...listProps} details={details} />
          )
        }
        pagination={<Pager query={query} total={data.total} change={setQuery} compact />}
        loadingOverlay={
          <Overlay loading={busy} error={error} retry={() => setQuery({ ...query })} />
        }
      />
      {editing !== undefined && (
        <CatalogEditor
          feeItemOptions={feeItemOptions}
          mobileDrawer
          resource={resource}
          editing={editing}
          defaults={{ servItemId: itemId }}
          typeOptions={types.map((row) => ({ value: row.id, label: typeLabel(row) }))}
          onCancel={() => setEditing(undefined)}
          onSaved={(id, body) => {
            setEditing(undefined)
            if (typeof body.servItemId === 'number' && body.servItemId !== itemId) {
              locate(body.servItemId)
              return
            }
            const row = savedRow(id, body, editing)
            const next = row && servicePageAfterSave(data, query, editing, row)
            if (next) setData(next)
            else syncPage()
          }}
        />
      )}
    </section>
  )
}
