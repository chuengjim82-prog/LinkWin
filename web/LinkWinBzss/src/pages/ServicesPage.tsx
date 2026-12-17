import { Fragment, useId, useEffectEvent, useEffect, useRef, useState } from 'react'
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import {
  Button,
  Checkbox,
  Form,
  Drawer,
  Modal,
  Alert,
  Segmented,
  Tag,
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
  ArrowLeftOutlined,
  DownOutlined,
  QuestionCircleOutlined,
  UpOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  ApartmentOutlined,
  SettingOutlined,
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
import guide from './ServicesPage.module.css'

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
  onBack,
  title,
  disabled,
  draft,
  setDraft,
  search,
  create
}: {
  selector?: React.ReactNode
  onBack?: () => void
  title: string
  disabled: boolean
  draft: string
  setDraft: (value: string) => void
  search: (keyword: string) => void
  create: () => void
}) {
  return (
    <>
      <div className={guide.heading}>
        {onBack && (
          <button type="button" className={guide.back} aria-label="返回产品服务" onClick={onBack}>
            <ArrowLeftOutlined aria-hidden />
            返回
          </button>
        )}
        {selector ?? <h2>{title}</h2>}
        {!selector && (
          <Button
            type="primary"
            data-action="create"
            disabled={disabled}
            icon={<PlusOutlined />}
            onClick={create}
            aria-label={`新增${title}`}
          >
            新增
          </Button>
        )}
      </div>
      <form
        className={guide.search}
        onSubmit={(event) => {
          event.preventDefault()
          if (!disabled) search(draft.trim())
        }}
      >
        <Input
          allowClear
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value)
            if (!event.target.value) search('')
          }}
          placeholder={selector ? '请输入关键字' : '搜索业务类型或编码'}
          aria-label={`${title}关键字`}
          disabled={disabled}
        />
        <Button
          htmlType="submit"
          disabled={disabled}
          aria-label={`查询${title}`}
          title="查询"
          icon={<SearchOutlined />}
        />
        {selector && (
          <Button
            type="primary"
            data-action="create"
            disabled={disabled}
            icon={<PlusOutlined />}
            onClick={create}
            aria-label={`新增${title}`}
          >
            新增
          </Button>
        )}
      </form>
    </>
  )
}

function Actions({
  labels = false,
  resource,
  row,
  name,
  edit,
  removed
}: {
  labels?: boolean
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
      <Tooltip title={labels ? null : '编辑'}>
        <Button
          type="text"
          size="small"
          className={common.editButton}
          icon={<EditOutlined />}
          aria-label={`编辑${resource.title} ${name}`}
          onClick={edit}
        >
          {labels ? '编辑' : null}
        </Button>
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
        >
          {labels ? '删除' : null}
        </Button>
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

const catalogs = [serv3Names, serv4Items, serv2Types]

const catalogGuides = {
  [serv3Names.path]: {
    intro: '产品服务用于报价和下单。每个产品可以由一项或多项基础服务组成。',
    example: '以海运清派为例',
    details: [
      ['产品服务', '清关派送（清派）'],
      ['服务组成', '① 清关 → ② 派送']
    ],
    explanation: '集装箱和散装船都能使用同一个清派产品，只需建一次。',
    heading: '如何配置清派产品',
    steps: [
      '选择「海运」，在「基础服务」中确认清关和派送已启用。',
      '回到「产品服务」，点击「新增」，填写编码和名称，按用途打开「销售」或「采购」。',
      '展开「更多设置（服务组成）」，勾选清关和派送后保存。',
      '点击产品卡片上的「组成」，确认清关排在派送之前。执行顺序按数字从小到大排列。'
    ],
    note: '如果只卖清关，也要为该产品配置一项基础服务「清关」。'
  },
  [serv4Items.path]: {
    intro: '基础服务是产品中的具体操作。同一业务类型下，多个产品可以复用同一项基础服务。',
    example: '以海运清关为例',
    details: [
      ['基础服务', '清关'],
      ['单项产品', '清关 → 只需清关'],
      ['组合产品', '清派 → 清关、派送']
    ],
    explanation: '两个产品都用到清关，只需在「基础服务」中建一次。',
    heading: '如何添加并复用基础服务',
    steps: [
      '选择「海运」，搜索「清关」。如果已有这项服务，确认它已启用即可。',
      '如果没有，点击「新增」，填写编码、中文名和英文名，打开「启用」后保存。',
      '切换到「产品服务」，点击目标产品的「组成」，再点击「新增组成」，勾选清关并添加。'
    ],
    note: '基础服务的「排序」控制列表顺序。产品内各项服务的执行顺序在「组成」中调整。'
  },
  [serv2Types.path]: {
    intro: '业务子类型用于细分同一业务类型下的业务。下单时，业务子类型和产品服务可以独立选择。',
    example: '以海运的两种运输方式为例',
    details: [
      ['业务类型', '海运'],
      ['业务子类型', '集装箱、散装船'],
      ['可共用的产品', '清关派送（清派）']
    ],
    explanation: '选择集装箱或散装船时，都可以选择清派，无需分别创建两个清派产品。',
    heading: '如何新增业务子类型',
    steps: [
      '在顶部选择「海运」，进入「业务子类型」，搜索要添加的子类型。',
      '点击「新增」，确认业务类型，填写编码、中文名和英文名。',
      '按需设置排序，打开「启用」后保存。每个子类型分别保存一条记录。'
    ],
    note: '如果要配置清关、派送等操作，请到「基础服务」中维护。'
  }
}

function ServiceGuide({ resource }: { resource: typeof serv3Names }) {
  const content = catalogGuides[resource.path]
  const [open, setOpen] = useState(false)
  return (
    <>
      <span className={guide.hint}>
        <Button
          size="small"
          type="link"
          icon={<QuestionCircleOutlined />}
          onClick={() => setOpen(true)}
        >
          配置说明
        </Button>
      </span>
      <Modal
        title={resource.title + '配置说明'}
        destroyOnHidden
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        width={540}
      >
        <div className={guide.body}>
          <p>{content.intro}</p>
          <section className={guide.example}>
            <h3>{content.example}</h3>
            <dl>
              {content.details.map(([label, value]) => (
                <Fragment key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </Fragment>
              ))}
            </dl>
            <p>{content.explanation}</p>
          </section>
          <h3>{content.heading}</h3>
          <ol>
            {content.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className={guide.note}>{content.note}</p>
        </div>
      </Modal>
    </>
  )
}

function useServicePages() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  function open(values: Record<string, string>, listQuery?: Query) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(values)) next.set(key, value)
    setParams(next, {
      state: { servicePage: true, listQuery: listQuery ?? location.state?.listQuery }
    })
  }
  function back() {
    if (location.state?.servicePage) navigate(-1)
    else setParams({}, { replace: true })
  }
  return { params, open, back, listQuery: location.state?.listQuery as Query | undefined }
}

function useServiceDrawer() {
  return useMediaQuery('(min-width: 768px)')
}

function ServiceSheet({
  title,
  back,
  saving = false,
  children,
  submit,
  error
}: {
  title: string
  back: () => void
  saving?: boolean
  children: React.ReactNode
  submit?: React.ReactNode
  error?: string
}) {
  const desktop = useServiceDrawer()
  const actions = submit && (
    <footer className={guide.actionsBar}>
      {error && <Alert type="error" title={error} />}
      <Button disabled={saving} onClick={back}>
        取消
      </Button>
      {submit}
    </footer>
  )

  if (desktop && submit)
    return (
      <Drawer
        open
        placement="right"
        size={520}
        title={<h1 className={guide.drawerTitle}>{title}</h1>}
        closable={{ placement: 'end', disabled: saving }}
        keyboard={!saving}
        mask={{ closable: false }}
        styles={{
          mask: { backgroundColor: 'rgba(15, 23, 42, 0.18)' },
          footer: { padding: 0, border: 0 }
        }}
        classNames={{ body: guide.drawerBody }}
        onClose={() => {
          if (!saving) back()
        }}
        footer={actions}
      >
        {children}
      </Drawer>
    )
  return (
    <section aria-label={title} className={guide.sheet}>
      <header>
        <Button
          type="text"
          disabled={saving}
          onClick={back}
          icon={<ArrowLeftOutlined aria-hidden />}
        >
          返回
        </Button>
        <h1>{title}</h1>
      </header>
      <div className={guide.sheetBody}>{children}</div>
      {actions}
    </section>
  )
}

function ServiceEditor(props: React.ComponentProps<typeof ResourceDialog>) {
  return (
    <ResourceDialog
      {...props}
      page={{
        formClass: guide.fields,
        fieldClass: (field) => (field.type === 'bool' ? guide.toggle : undefined),
        render: (form, title, saving, formId, error) => (
          <ServiceSheet
            title={title}
            back={props.onCancel}
            saving={saving}
            error={error}
            submit={
              <Button type="primary" htmlType="submit" form={formId} loading={saving}>
                保存
              </Button>
            }
          >
            {form}
          </ServiceSheet>
        )
      }}
    />
  )
}

function unavailable(back: () => void) {
  return (
    <ServiceSheet title="记录不可用" back={back}>
      <Empty description="当前列表中找不到这条记录，请返回后重新选择。" />
    </ServiceSheet>
  )
}

function KindTabs({
  kinds,
  selectedId,
  select
}: {
  kinds: Serv1Kind[]
  selectedId?: number
  select: (id: number) => void
}) {
  const active = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    active.current?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
  }, [selectedId])
  return (
    <div className={guide.kindTabs} role="tablist" aria-label="业务类型">
      {kinds.map((kind, index) => {
        const selected = kind.id === selectedId
        return (
          <button
            type="button"
            role="tab"
            id={`kind-tab-${kind.id}`}
            aria-controls="service-catalog"
            key={kind.id}
            ref={selected ? active : undefined}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            title={kind.nameCn + '（' + kind.code + '）'}
            onClick={() => select(kind.id)}
            onKeyDown={(event) => {
              let next: number
              switch (event.key) {
                case 'ArrowRight':
                  next = (index + 1) % kinds.length
                  break
                case 'ArrowLeft':
                  next = (index + kinds.length - 1) % kinds.length
                  break
                case 'Home':
                  next = 0
                  break
                case 'End':
                  next = kinds.length - 1
                  break
                default:
                  return
              }
              event.preventDefault()
              event.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus()
              select(kinds[next].id)
            }}
          >
            {kind.nameCn}
          </button>
        )
      })}
    </div>
  )
}

export function ServicesPage() {
  const { params, open, back } = useServicePages()
  const choosing = params.has('kinds')
  const editingKind = params.get('kindEdit')
  const desktop = useServiceDrawer()
  const detail = (!desktop && params.has('edit')) || params.has('product')
  const [resource, setResource] = useState(
    () => catalogs.find((c) => c.path === params.get('catalog')) ?? serv3Names
  )
  const navigate = useNavigate()
  const [kinds, setKinds] = useState<Serv1Kind[]>([])
  const [query, setQuery] = useState(initialQuery)
  const [draft, setDraft] = useState('')
  const [selectedId, setSelectedId] = useState<number>()
  const editing = editingKind === 'new' ? null : kinds.find((k) => k.id === Number(editingKind))
  const [reload, setReload] = useState<{ target?: number }>(() => ({
    target: Number(params.get('kind')) || undefined
  }))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const viewport = useRef<HTMLDivElement>(null)
  const filtered = filterKinds(kinds, query.keyword)
  const visible = filtered.slice((query.page - 1) * query.size, query.page * query.size)
  const selected = kinds.find((kind) => kind.id === selectedId) ?? kinds[0]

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
    setQuery({ ...next, page })
    const preferred = target ?? selectedId
    setSelectedId(rows.find((kind) => kind.id === preferred)?.id ?? rows[0]?.id)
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
  }, [selected?.id, query, loading, choosing, editingKind])

  const blocked = loading || !!error
  const kindList = (
    <section className={styles.types + ' ' + guide.kinds} aria-label="业务类型">
      <DataListLayout
        loading={loading}
        interactionBlocked={blocked}
        tableViewportRef={viewport}
        filters={
          <Controls
            title={serv1Kinds.title}
            onBack={back}
            disabled={blocked}
            draft={draft}
            setDraft={setDraft}
            search={(keyword) => changePage({ ...query, keyword, page: 1 })}
            create={() => open({ kindEdit: 'new' })}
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
                    onClick={() => {
                      setSelectedId(kind.id)
                      back()
                    }}
                    title={`${kind.nameCn}（${kind.code}）`}
                  >
                    <strong>{kind.nameCn}</strong>
                    <span>{kind.code}</span>
                  </button>
                  <Actions
                    resource={serv1Kinds}
                    row={kind}
                    name={kind.nameCn}
                    edit={() => open({ kindEdit: String(kind.id) })}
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
    </section>
  )
  const hideList = choosing || !!editingKind
  return (
    <>
      {editingKind &&
        (editing !== undefined ? (
          <ServiceEditor
            resource={serv1Kinds}
            editing={editing}
            onCancel={back}
            onSaved={(id) => {
              setReload({ target: editing ? selected?.id : id })
              back()
            }}
          />
        ) : loading ? (
          <Spin />
        ) : (
          unavailable(back)
        ))}
      {choosing && (desktop || !editingKind) && kindList}
      <section
        className={detail ? guide.detail : guide.catalog}
        hidden={hideList}
        aria-label="产品服务"
      >
        {!detail && !hideList && (
          <div className={guide.switcher}>
            {loading ? (
              <Spin size="small" />
            ) : error ? (
              <Button type="link" onClick={() => setReload({ ...reload })}>
                加载失败，重试
              </Button>
            ) : kinds.length ? (
              <KindTabs
                kinds={kinds}
                selectedId={selected?.id}
                select={(id) => changePage(query, kinds, id)}
              />
            ) : (
              <span>暂无业务类型</span>
            )}
            <Button
              className={guide.manage}
              type="link"
              icon={<SettingOutlined aria-hidden />}
              aria-label="管理业务类型"
              onClick={() => open({ kinds: '1' })}
            >
              管理
            </Button>
            <ServiceGuide resource={resource} />
          </div>
        )}
        <TypePanel
          key={resource.path + selected?.id}
          resource={resource}
          selectResource={setResource}
          kind={selected}
          kinds={kinds}
          blocked={blocked}
          kindsLoading={loading}
          locate={(target) => changePage(query, kinds, target)}
        />
      </section>
    </>
  )
}

function TypePanel({
  resource,
  selectResource,
  kind,
  kinds,
  blocked,
  kindsLoading,
  locate
}: {
  resource: typeof serv3Names
  selectResource: (resource: typeof serv3Names) => void
  kind?: Serv1Kind
  kinds: Serv1Kind[]
  blocked: boolean
  kindsLoading: boolean
  locate: (id: number) => void
}) {
  const navigate = useNavigate()
  const desktop = useServiceDrawer()
  const compact = useMediaQuery('(max-width: 1280px)')
  const catalogOptions = catalogs.map((c) => ({ label: c.title, value: c.path }))
  const changeCatalog = (path: string) => selectResource(catalogs.find((c) => c.path === path)!)
  const { params, open, back, listQuery } = useServicePages()
  const context = { kind: String(kind?.id), catalog: resource.path }
  const servKindId = kind?.id
  const [query, setQuery] = useState(listQuery ?? initialQuery)
  const [draft, setDraft] = useState(query.keyword)
  const [data, setData] = useState<Page<CatalogRow>>({ items: [], total: 0 })
  const matchesContext =
    params.get('catalog') === resource.path && Number(params.get('kind')) === servKindId
  const editId = params.get('edit')
  const editing = !matchesContext
    ? undefined
    : editId === 'new'
      ? null
      : data.items.find((row) => row.id === Number(editId))
  const product =
    matchesContext && data.items.find((row) => row.id === Number(params.get('product')))
  const [loading, setLoading] = useState(!!servKindId)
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

  function actions(row: CatalogRow) {
    return (
      <footer>
        {resource === serv3Names ? (
          <Button
            size="small"
            type="link"
            aria-label="组成"
            icon={<ApartmentOutlined aria-hidden />}
            onClick={() => open({ ...context, product: String(row.id) }, query)}
          >
            组成
          </Button>
        ) : (
          row.sortIndex != null && <small>排序 {String(row.sortIndex)}</small>
        )}
        <Actions
          labels
          resource={resource}
          row={row}
          name={row.nameCn}
          edit={() => open({ ...context, edit: String(row.id) }, query)}
          removed={() => setQuery((current) => ({ ...current }))}
        />
      </footer>
    )
  }
  function metadata(row: CatalogRow) {
    const detail = row.code + (row.nameEn ? ' · ' + row.nameEn : '')
    return (
      <div className={guide.meta}>
        <small title={detail}>{detail}</small>
      </div>
    )
  }
  function status(row: CatalogRow) {
    return (
      <Tag color={row.isActived ? 'success' : 'default'} variant="filled">
        {row.isActived ? '启用' : '停用'}
      </Tag>
    )
  }
  function usage(row: CatalogRow) {
    return (
      <div className={guide.usage}>
        {!!row.isSale && (
          <Tag color="blue" variant="filled">
            销售
          </Tag>
        )}
        {!!row.isBuy && (
          <Tag color="cyan" variant="filled">
            采购
          </Tag>
        )}
        {!row.isSale && !row.isBuy && '未设置'}
      </div>
    )
  }
  const empty = (
    <Empty
      image={Empty.PRESENTED_IMAGE_SIMPLE}
      description={query.keyword ? '未找到匹配的记录' : '暂无' + resource.title}
    />
  )

  return (
    <>
      <section
        hidden={(!desktop && !!editId) || params.has('product')}
        id="service-catalog"
        role="tabpanel"
        aria-labelledby={kind ? `kind-tab-${kind.id}` : undefined}
        className={styles.items}
        aria-label={resource.title}
      >
        <DataListLayout
          loading={loading}
          interactionBlocked={blocked || loading || !!error}
          tableViewportRef={viewport}
          filters={
            <Controls
              title={resource.title}
              selector={
                <Segmented
                  block
                  aria-label="服务分类"
                  value={resource.path}
                  options={catalogOptions}
                  onChange={changeCatalog}
                />
              }
              disabled={!kind || blocked || loading}
              draft={draft}
              setDraft={setDraft}
              search={(keyword) => setQuery({ ...query, keyword, page: 1 })}
              create={() => open({ ...context, edit: 'new' }, query)}
            />
          }
          table={
            kind ? (
              data.items.length ? (
                <div className={guide.grid}>
                  {data.items.map((row) => (
                    <article key={row.id} className={guide.card}>
                      <div>
                        <div className={guide.identity}>
                          <strong>{row.nameCn}</strong>
                          {resource === serv3Names && usage(row)}
                        </div>
                        {status(row)}
                      </div>
                      {metadata(row)}
                      {!!row.remark && <p>{String(row.remark)}</p>}
                      {actions(row)}
                    </article>
                  ))}
                </div>
              ) : (
                !loading && !error && empty
              )
            ) : (
              !blocked && (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="请先选择业务类型" />
              )
            )
          }
          pagination={
            <Pager query={query} total={data.total} change={setQuery} compact={compact} />
          }
          loadingOverlay={
            <Overlay loading={loading} error={error} retry={() => setQuery({ ...query })} />
          }
        />
      </section>
      {product && <Composition product={product} close={back} />}
      {((params.has('product') && !product) || (editId && editing === undefined)) &&
        (loading || kindsLoading ? <Spin /> : unavailable(back))}
      {editId && editing !== undefined && (
        <ServiceEditor
          resource={resource}
          editing={editing}
          defaults={{ servKindId }}
          extraField={
            resource === serv3Names
              ? {
                  name: 'servItemIds',
                  resetOn: 'servKindId',
                  render: (saving) => <CompositionSettings product={editing} disabled={saving} />
                }
              : undefined
          }
          typeOptions={kinds.map((row) => ({
            value: row.id,
            label: `${row.nameCn}（${row.code}）`
          }))}
          onCancel={back}
          onSaved={(_, body) => {
            back()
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
    </>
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

function CompositionSettings({
  product,
  disabled,
  value,
  onChange
}: {
  product: CatalogRow | null
  disabled: boolean
  value?: number[]
  onChange?: (ids: number[] | undefined) => void
}) {
  const panelId = useId()
  const kindId = Form.useWatch<number>('servKindId')
  const [open, setOpen] = useState(false)
  const [requested, setRequested] = useState(false)
  const [version, setVersion] = useState(0)
  const [data, setData] = useState<{
    kindId: number
    version: number
    options: { value: number; label: string }[]
    original: number[]
    error?: string
  }>()
  const productId = product?.servKindId === kindId ? product?.id : undefined
  const navigate = useNavigate()
  useEffect(() => {
    if (!requested || !kindId) return
    const controller = new AbortController()
    const { signal } = controller
    Promise.all([
      loadAll<CatalogRow>('/bzss/api/base/serv4-item', { servKindId: String(kindId) }, signal),
      productId
        ? loadAll<Part>('/bzss/api/base/services', { servNameId: String(productId) }, signal)
        : Promise.resolve([])
    ])
      .then(([items, rows]) => {
        if (signal.aborted) return
        if (
          items.some((i) => i.servKindId !== kindId) ||
          rows.some((r) => r.servNameId !== productId)
        )
          throw new Error('服务归属不匹配，请刷新后重试')
        const original = rows.filter((r) => r.isActived).map((r) => r.servItemId)
        const options = items
          .filter((i) => i.isActived || original.includes(i.id))
          .map((i) => ({
            value: i.id,
            label: i.nameCn + '（' + i.code + '）' + (i.isActived ? '' : '（停用）')
          }))
        for (const id of original) {
          if (!options.some((o) => o.value === id))
            options.push({ value: id, label: '不可用服务 #' + id })
        }
        setData({ kindId, version, original, options })
      })
      .catch((error) => {
        if (signal.aborted) return
        if (error instanceof ApiError && error.status === 401) navigate('/login', { replace: true })
        else
          setData({
            kindId,
            version,
            original: [],
            options: [],
            error: error instanceof Error ? error.message : '加载失败'
          })
      })
    return () => controller.abort()
  }, [requested, kindId, productId, version, navigate])

  return (
    <div className={common.settings}>
      <Button
        block
        htmlType="button"
        aria-expanded={open}
        aria-controls={panelId}
        disabled={disabled}
        onClick={() => {
          setRequested(true)
          setOpen(!open)
        }}
      >
        更多设置（服务组成）
        {open ? <UpOutlined /> : <DownOutlined />}
      </Button>
      <div id={panelId} hidden={!open}>
        <fieldset aria-label="服务组成">
          {!kindId ? (
            '请先选择业务类型'
          ) : !data || data.kindId !== kindId || data.version !== version ? (
            <Spin size="small" />
          ) : data.error ? (
            <Alert
              type="error"
              title={data.error}
              action={<Button onClick={() => setVersion(version + 1)}>重试</Button>}
            />
          ) : !data.options.length ? (
            '当前业务类型暂无可用的基础服务'
          ) : (
            <Checkbox.Group<number>
              className={common.settingOptions}
              disabled={disabled}
              options={data.options}
              value={value ?? data.original}
              onChange={(ids) =>
                onChange?.(
                  ids.length === data.original.length &&
                    ids.every((id) => data.original.includes(id))
                    ? undefined
                    : ids
                )
              }
            />
          )}
        </fieldset>
      </div>
    </div>
  )
}

function AddPartsPage({
  product,
  options,
  close,
  saved
}: {
  product: CatalogRow
  options: { value: number; label: string }[]
  close: () => void
  saved: () => void
}) {
  const navigate = useNavigate()
  const [failure, setFailure] = useState('')
  const [ids, setIds] = useState<number[]>([])
  const [saving, setSaving] = useState(false)
  async function save() {
    if (saving || !ids.length) return
    setSaving(true)
    try {
      await api('/bzss/api/base/services/append/' + product.id, {
        method: 'POST',
        body: JSON.stringify(ids)
      })
      message.success(`已添加 ${ids.length} 项基础服务`)
      saved()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) navigate('/login', { replace: true })
      else setFailure(error instanceof Error ? error.message : '添加失败')
    } finally {
      setSaving(false)
    }
  }
  return (
    <ServiceSheet
      title="新增产品服务组成"
      back={close}
      saving={saving}
      error={failure}
      submit={
        <Button type="primary" loading={saving} disabled={!ids.length} onClick={save}>
          {ids.length ? '添加（' + ids.length + '）' : '添加'}
        </Button>
      }
    >
      <div>
        <p>为「{product.nameCn}」勾选基础服务。新项目按下方顺序追加到已有组成之后。</p>
        <div className={common.settings}>
          <Checkbox.Group<number>
            aria-label="基础服务"
            className={common.settingOptions}
            options={options}
            value={ids}
            disabled={saving}
            onChange={setIds}
          />
        </div>
      </div>
    </ServiceSheet>
  )
}

function Composition({ product, close }: { product: CatalogRow; close: () => void }) {
  const navigate = useNavigate()
  const mobile = useMediaQuery('(max-width: 640px)')
  const [rows, setRows] = useState<Part[]>([])
  const [items, setItems] = useState<CatalogRow[]>([])
  const { params, open, back } = useServicePages()
  const desktop = useServiceDrawer()
  const partId = params.get('part')
  const editing = rows.find((row) => row.id === Number(partId))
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
  function saved() {
    back()
    refresh()
  }
  function partEditor() {
    if (loading) return <Spin />
    if (partId === 'new')
      return <AddPartsPage product={product} options={options} close={back} saved={saved} />
    if (!editing) return unavailable(back)
    return (
      <ServiceEditor
        resource={composition}
        editing={editing}
        fixedValues={{ servNameId: product.id }}
        typeOptions={options}
        onCancel={back}
        onSaved={saved}
      />
    )
  }
  const editor = partId && !error ? partEditor() : null
  if (editor && !desktop) return editor
  return (
    <>
      {editor}
      <ServiceSheet title={product.nameCn + ' · 产品服务组成'} back={close}>
        <div className={guide.composition}>
          {error ? (
            <Alert type="error" title={error} action={<Button onClick={refresh}>重试</Button>} />
          ) : (
            <>
              <Button
                type="primary"
                data-action="create"
                icon={<PlusOutlined />}
                disabled={loading || !options.length}
                onClick={() => open({ part: 'new' })}
              >
                新增组成
              </Button>
              {!loading && !options.length && (
                <p>暂无可添加项，请先维护同一业务类型下的基础服务。</p>
              )}
              <Table<Part>
                loading={loading}
                rowKey="id"
                dataSource={rows}
                pagination={false}
                tableLayout="fixed"
                size="small"
                columns={[
                  ...(mobile
                    ? [
                        {
                          title: '基础服务',
                          dataIndex: 'servItemNameCn',
                          render: (name: string, row: Part) => (
                            <div className={guide.identity}>
                              <strong>{name}</strong>
                              <small>
                                顺序 {row.sortIndex ?? '—'} · {row.isActived ? '启用' : '停用'}
                              </small>
                              {!!row.remark && <small>{String(row.remark)}</small>}
                            </div>
                          )
                        }
                      ]
                    : [
                        { title: '执行顺序', dataIndex: 'sortIndex', width: 90 },
                        { title: '基础服务', dataIndex: 'servItemNameCn' },
                        {
                          title: '启用',
                          dataIndex: 'isActived',
                          width: 60,
                          render: (v: boolean) => (v ? '是' : '否')
                        },
                        { title: '备注', dataIndex: 'remark', ellipsis: true }
                      ]),
                  {
                    title: '操作',
                    width: mobile ? 106 : 90,
                    render: (_, row) => (
                      <Actions
                        row={row}
                        resource={composition}
                        name={row.servItemNameCn}
                        edit={() => open({ part: String(row.id) })}
                        removed={refresh}
                      />
                    )
                  }
                ]}
              />
            </>
          )}
        </div>
      </ServiceSheet>
    </>
  )
}
