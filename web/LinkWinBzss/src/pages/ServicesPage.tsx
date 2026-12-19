import MultiLangText from '@shared/components/MultiLangText'
import useLanguage from '@shared/i18n/useLanguage'
import ContinueAdding from '@shared/components/ContinueAdding'
import DataList from '@shared/components/DataList'
import { ServiceTabs } from './ServiceTabs'
import { serviceOrder, servicePageAfterSave } from './serviceList'
import FormSection from '@shared/components/FormSection'
import EditorDrawer from '@shared/components/EditorDrawer'
import useEditorDrawer from '@shared/components/useEditorDrawer'
import { Fragment, useEffectEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import {
  Button,
  Checkbox,
  Form,
  Modal,
  Alert,
  Segmented,
  Tag,
  Empty,
  Input,
  Spin,
  message
} from 'antd'
import {
  ArrowLeftOutlined,
  AppstoreOutlined,
  ToolOutlined,
  BranchesOutlined,
  QuestionCircleOutlined,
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
import { Actions, CatalogEditor, Overlay, Pager } from './CatalogControls'
import common from './ResourcePage.module.css'
import guide from './ServicesPage.module.css'

type Names = Record<string, string | null>

function useCatalogName() {
  const { langCode, defaultCode } = useLanguage()
  return (names: Names) => names[langCode] || names[defaultCode] || names.zh || ''
}

type Serv1Kind = {
  sortIndex: number
  id: number
  code: string
  names: Names
  displayName: string
  remark?: string | null
  creatorNic?: string
  updaterNic?: string
  deleterNic?: string
}
export type CatalogRow = {
  id: number
  servKindId: number
  code: string
  names: Names
  displayName: string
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
      ...Object.values(kind.names ?? {}),
      kind.displayName,
      kind.code,
      kind.remark,
      kind.creatorNic,
      kind.updaterNic,
      kind.deleterNic
    ].some((value) => value?.toLowerCase().includes(text))
  )
}

function Controls({
  onBack,
  title,
  disabled,
  draft,
  setDraft,
  search,
  create
}: {
  onBack?: () => void
  title: string
  disabled: boolean
  draft: string
  setDraft: (value: string) => void
  search: (keyword: string) => void
  create: () => void
}) {
  const addButton = (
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
  )
  return (
    <>
      {onBack && (
        <div className={guide.heading}>
          <button type="button" className={guide.back} aria-label="返回产品服务" onClick={onBack}>
            <ArrowLeftOutlined aria-hidden />
            返回
          </button>
          <h2>{title}</h2>
          {addButton}
        </div>
      )}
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
          placeholder={onBack ? '搜索业务类型或编码' : '请输入关键字'}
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
        {!onBack && addButton}
      </form>
    </>
  )
}

const catalogEntries = [
  { resource: serv3Names, icon: <AppstoreOutlined /> },
  { resource: serv4Items, icon: <ToolOutlined /> },
  { resource: serv2Types, icon: <BranchesOutlined /> }
]
const catalogs = catalogEntries.map(({ resource }) => resource)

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
      '点击「服务组成」右侧的「调整」，勾选清关和派送后保存。',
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
    intro: '业务子类用于细分同一业务类型下的业务。下单时，业务子类和产品服务可以独立选择。',
    example: '以海运的两种运输方式为例',
    details: [
      ['业务类型', '海运'],
      ['业务子类', '集装箱、散装船'],
      ['可共用的产品', '清关派送（清派）']
    ],
    explanation: '选择集装箱或散装船时，都可以选择清派，无需分别创建两个清派产品。',
    heading: '如何新增业务子类',
    steps: [
      '在顶部选择「海运」，进入「业务子类」，搜索要添加的子类型。',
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
  function continueAdding(key: string) {
    if (params.get(key) === 'new') return
    const next = new URLSearchParams(params)
    next.set(key, 'new')
    setParams(next, { replace: true, state: location.state })
  }
  return {
    params,
    open,
    back,
    continueAdding,
    listQuery: location.state?.listQuery as Query | undefined
  }
}

function unavailable(back: () => void) {
  return (
    <EditorDrawer title="记录不可用" onCancel={back}>
      <Empty description="当前列表中找不到这条记录，请返回后重新选择。" />
    </EditorDrawer>
  )
}

export function ServicesPage() {
  const display = useCatalogName()
  const { params, open, back, continueAdding } = useServicePages()
  const choosing = params.has('kinds')
  const editingKind = params.get('kindEdit')
  const desktop = useEditorDrawer()
  const detail = !desktop && (params.has('edit') || params.has('product'))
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
  }, [selected?.id, query, loading, choosing])

  const blocked = loading || !!error
  const kindList = (
    <section hidden={!desktop && !!editingKind} className={guide.kinds} aria-label="业务类型">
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
                  className={guide.typeRow}
                  data-selected={selected?.id === kind.id}
                >
                  <button
                    type="button"
                    className={guide.typeButton}
                    aria-pressed={selected?.id === kind.id}
                    onClick={() => {
                      setSelectedId(kind.id)
                      back()
                    }}
                    title={`${kind.displayName}（${kind.code}）`}
                  >
                    <strong>{kind.displayName}</strong>
                    <span>{kind.code}</span>
                  </button>
                  <Actions
                    resource={serv1Kinds}
                    row={kind}
                    name={kind.displayName}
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
          <CatalogEditor
            resource={serv1Kinds}
            moreFields={['isActived', 'remark']}
            editing={editing}
            onCancel={back}
            onSaved={(id, body, keepAdding) => {
              if (keepAdding) continueAdding('kindEdit')
              else back()
              const { code, names, sortIndex, remark } = body
              if (
                !Number.isSafeInteger(id) ||
                id <= 0 ||
                typeof code !== 'string' ||
                !names ||
                typeof names !== 'object' ||
                Array.isArray(names) ||
                typeof sortIndex !== 'number'
              ) {
                setReload({})
                return
              }
              const row = {
                ...editing,
                isActived: body.isActived,
                id,
                code,
                names,
                displayName: display(names),
                sortIndex,
                remark: typeof remark === 'string' ? remark : null
              }
              const next = [...kinds.filter((kind) => kind.id !== id), row].sort(serviceOrder)
              setKinds(next)
              // 新增类型不切走原来选中的服务列表。
              setSelectedId(selected?.id ?? id)
              const last = Math.max(
                1,
                Math.ceil(filterKinds(next, query.keyword).length / query.size)
              )
              if (query.page > last) setQuery({ ...query, page: last })
            }}
          />
        ) : loading ? (
          <Spin />
        ) : (
          unavailable(back)
        ))}
      {choosing && kindList}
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
              <ServiceTabs
                label="业务类型"
                panel="service-catalog"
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

function serviceStatus(active: boolean) {
  return (
    <Tag color={active ? 'success' : 'default'} variant="filled">
      {active ? '启用' : '停用'}
    </Tag>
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
  const desktop = useEditorDrawer()
  const display = useCatalogName()
  const compact = useMediaQuery('(max-width: 1280px)')
  const catalogOptions = catalogEntries.map(({ resource, icon }) => ({
    label: resource.title,
    value: resource.path,
    icon
  }))
  const changeCatalog = (path: string) => selectResource(catalogs.find((c) => c.path === path)!)
  const { params, open, back, continueAdding, listQuery } = useServicePages()
  const context = { kind: String(kind?.id), catalog: resource.path }
  const servKindId = kind?.id
  const [{ query, background }, setRequest] = useState({
    query: listQuery ?? initialQuery,
    background: false
  })
  const setQuery = (next: Query) => setRequest({ query: next, background: false })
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
          setRequest({ query: { ...query, page: last }, background })
          return
        }
        setData(page)
        if (!background) viewport.current?.scrollTo(0, 0)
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
  }, [servKindId, query, navigate, resource, background])

  function actions(row: CatalogRow) {
    return (
      <footer className={desktop ? guide.tableActions : undefined}>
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
          !desktop && row.sortIndex != null && <small>排序 {String(row.sortIndex)}</small>
        )}
        <Actions
          labels={!desktop}
          resource={resource}
          row={row}
          name={row.displayName}
          edit={() => open({ ...context, edit: String(row.id) }, query)}
          removed={() => setRequest({ query: { ...query }, background: true })}
        />
      </footer>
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

  const productCatalog = resource === serv3Names
  const columns = resource.columns
    .filter(({ dataIndex }) => dataIndex !== 'isBuy')
    .map(({ dataIndex: key, title }) => ({
      key,
      title: key === 'isSale' ? '用途' : key === 'isActived' ? '状态' : title,
      width: ({ code: 112, isSale: 136, sortIndex: 76, isActived: 88 } as Record<string, number>)[
        key
      ],
      render: (row: CatalogRow) =>
        key === 'names' ? (
          <MultiLangText value={row.names} mode="subtitle" />
        ) : key === 'isSale' ? (
          usage(row)
        ) : key === 'isActived' ? (
          serviceStatus(!!row.isActived)
        ) : (
          String(row[key] ?? '')
        )
    }))
  return (
    <>
      <section
        hidden={!desktop && (!!editId || params.has('product'))}
        id="service-catalog"
        role="tabpanel"
        aria-labelledby={kind ? `service-catalog-tab-${kind.id}` : undefined}
        className={guide.items}
        aria-label={resource.title}
      >
        <Segmented
          className={guide.catalogTabs}
          block
          aria-label="服务分类"
          value={resource.path}
          options={catalogOptions}
          onChange={changeCatalog}
        />
        <DataList<CatalogRow>
          loading={loading && !background}
          interactionBlocked={blocked || loading || !!error}
          tableViewportRef={viewport}
          filters={
            <Controls
              title={resource.title}
              disabled={!kind || blocked || (loading && !background)}
              draft={draft}
              setDraft={setDraft}
              search={(keyword) => setQuery({ ...query, keyword, page: 1 })}
              create={() => open({ ...context, edit: 'new' }, query)}
            />
          }
          dataSource={kind ? data.items : []}
          columns={columns}
          tableWidth={productCatalog ? 1000 : 800}
          actionWidth={productCatalog ? 166 : 104}
          actions={actions}
          empty={
            kind
              ? empty
              : !blocked && (
                  <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="请先选择业务类型" />
                )
          }
          cardClassName={guide.card}
          cardContent={(row, buttons) => {
            const detail = row.code
            return (
              <>
                <div>
                  <div className={guide.identity}>
                    <MultiLangText value={row.names} mode="subtitle" />
                    {productCatalog && usage(row)}
                  </div>
                  {serviceStatus(!!row.isActived)}
                </div>
                <div className={guide.meta}>
                  <small title={detail}>{detail}</small>
                </div>
                {!!row.remark && <p>{String(row.remark)}</p>}
                {buttons}
              </>
            )
          }}
          page={{
            current: query.page,
            size: query.size,
            total: data.total,
            compact,
            onChange: (page, size) => setQuery({ ...query, page, size })
          }}
          error={error}
          retry={() => setQuery({ ...query })}
        />
      </section>
      {product && <Composition product={product} close={back} />}
      {((params.has('product') && !product) || (editId && editing === undefined)) &&
        (loading || kindsLoading ? <Spin /> : unavailable(back))}
      {editId && editing !== undefined && (
        <CatalogEditor
          resource={resource}
          editing={editing}
          defaults={{ servKindId }}
          moreFields={
            productCatalog ? ['isSale', 'isBuy', 'isActived', 'remark'] : ['isActived', 'remark']
          }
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
            label: `${row.displayName}（${row.code}）`
          }))}
          onCancel={back}
          onSaved={(id, body, keepAdding) => {
            if (keepAdding) continueAdding('edit')
            else back()
            const changes = Object.fromEntries(
              resource.fields.map(({ name }) => [name, body[name]])
            )
            if (typeof body.servKindId === 'number' && body.servKindId !== servKindId) {
              if (keepAdding) setRequest({ query: { ...query }, background: true })
              else locate(body.servKindId)
              return
            }
            const row =
              typeof body.servKindId === 'number' &&
              typeof body.code === 'string' &&
              body.names &&
              typeof body.names === 'object' &&
              !Array.isArray(body.names)
                ? {
                    ...editing,
                    ...changes,
                    id,
                    servKindId: body.servKindId,
                    code: body.code,
                    names: body.names,
                    displayName: display(body.names)
                  }
                : undefined
            const next = row && servicePageAfterSave(data, query, editing, row)
            if (next) setData(next)
            else {
              if (editing && row)
                setData({ ...data, items: data.items.map((item) => (item.id === id ? row : item)) })
              setRequest({ query: { ...query }, background: true })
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
  servItemDisplayName: string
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
  const kindId = Form.useWatch<number>('servKindId')
  const [requested, setRequested] = useState(!!product)
  const [version, setVersion] = useState(0)
  const [data, setData] = useState<{
    kindId: number
    version: number
    options: { value: number; label: string; name: string }[]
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
            name: i.displayName,
            label: i.displayName + '（' + i.code + '）' + (i.isActived ? '' : '（停用）')
          }))
        for (const id of original) {
          if (!options.some((o) => o.value === id))
            options.push({ value: id, name: '不可用服务 #' + id, label: '不可用服务 #' + id })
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

  const current = data && data.kindId === kindId && data.version === version ? data : undefined
  const selected =
    current?.options.filter((option) => (value ?? current.original).includes(option.value)) ?? []
  const hint = !kindId
    ? '请先选择业务类型'
    : current?.error
      ? '加载失败'
      : requested && !current
        ? '加载中…'
        : '暂未选择'
  return (
    <div className={common.settings}>
      <FormSection
        title="服务组成"
        expandText="调整"
        disabled={disabled}
        onOpenChange={(open) => {
          if (open) setRequested(true)
        }}
        summary={
          selected.length
            ? selected.map((option) => (
                <Tag key={option.value} color="blue">
                  {option.name}
                </Tag>
              ))
            : hint
        }
      >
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
      </FormSection>
    </div>
  )
}

function AddPartsPage({
  continuing,
  product,
  options,
  close,
  saved
}: {
  product: CatalogRow
  options: { value: number; label: string }[]
  close: () => void
  continuing: boolean
  saved: (keepAdding: boolean) => void
}) {
  const navigate = useNavigate()
  const [failure, setFailure] = useState('')
  const [keepAdding, setKeepAdding] = useState(continuing)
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
      saved(keepAdding && ids.length < options.length)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) navigate('/login', { replace: true })
      else setFailure(error instanceof Error ? error.message : '添加失败')
    } finally {
      setSaving(false)
    }
  }
  return (
    <EditorDrawer
      title="新增产品服务组成"
      footerStart={
        options.length > 1 && (
          <ContinueAdding checked={keepAdding} onChange={setKeepAdding} disabled={saving} />
        )
      }
      onCancel={close}
      saving={saving}
      error={failure}
      submit={
        <Button type="primary" loading={saving} disabled={!ids.length} onClick={save}>
          {ids.length ? '添加（' + ids.length + '）' : '添加'}
        </Button>
      }
    >
      <div>
        <p>为「{product.displayName}」勾选基础服务。新项目按下方顺序追加到已有组成之后。</p>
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
    </EditorDrawer>
  )
}

function Composition({ product, close }: { product: CatalogRow; close: () => void }) {
  const navigate = useNavigate()
  const [rows, setRows] = useState<Part[]>([])
  const [items, setItems] = useState<CatalogRow[]>([])
  const { params, open, back, continueAdding } = useServicePages()
  const desktop = useEditorDrawer()
  const partId = params.get('part')
  const listRef = useRef<HTMLDivElement>(null)
  const scrollTop = useRef(0)
  const [continuing, setContinuing] = useState(false)
  function openPart(part: string) {
    setContinuing(false)
    if (!desktop) scrollTop.current = listRef.current?.closest('main')?.scrollTop ?? 0
    open({ part })
  }
  useLayoutEffect(() => {
    if (!desktop) listRef.current?.closest('main')?.scrollTo(0, scrollTop.current)
  }, [partId, desktop])
  const editing = rows.find((row) => row.id === Number(partId))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [request, setRequest] = useState<{ options?: CatalogRow[] }>({})
  const refresh = () => setRequest(error ? {} : { options: items })
  const syncing = loading && !!request.options
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setLoading(true)
    setError('')
    Promise.all([
      loadAll<Part>('/bzss/api/base/services-view', { servNameId: String(product.id) }, signal),
      request.options ??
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
  }, [product.id, product.servKindId, navigate, request])
  const options = items
    .filter(
      (i) =>
        i.id === editing?.servItemId ||
        (i.isActived && !rows.some((r) => r.isActived && r.servItemId === i.id))
    )
    .map((i) => ({ value: i.id, label: i.displayName + '（' + i.code + '）' }))
  function continueParts() {
    setContinuing(true)
    continueAdding('part')
  }
  function saved(keepAdding = false) {
    if (keepAdding) continueParts()
    else back()
    refresh()
  }
  function partEditor() {
    if (loading) return <Spin />
    if (partId === 'new')
      return (
        <AddPartsPage
          continuing={continuing}
          product={product}
          options={options}
          close={back}
          saved={saved}
        />
      )
    if (!editing) return unavailable(back)
    return (
      <CatalogEditor
        resource={composition}
        moreFields={['isActived', 'remark']}
        editing={editing}
        fixedValues={{ servNameId: product.id }}
        typeOptions={options}
        onCancel={back}
        onSaved={(id, body, keepAdding) => {
          const item = items.find((item) => item.id === body.servItemId)
          if (!item || typeof body.sortIndex !== 'number' || typeof body.isActived !== 'boolean') {
            saved()
            return
          }
          const row = {
            ...editing,
            ...body,
            id,
            servItemId: item.id,
            servItemDisplayName: item.displayName,
            sortIndex: body.sortIndex,
            isActived: body.isActived
          }
          const next = rows.map((part) => (part.id === id ? row : part)).sort(serviceOrder)
          setRows(next)
          if (
            keepAdding &&
            items.some(
              (i) => i.isActived && !next.some((r) => r.isActived && r.servItemId === i.id)
            )
          )
            continueParts()
          else back()
        }}
      />
    )
  }
  const partForm = partId && !error ? partEditor() : null
  if (partForm && !desktop) return partForm
  return (
    <EditorDrawer
      title={product.displayName + ' · 产品服务组成'}
      onCancel={close}
      drawerWithoutSubmit
      width={640}
    >
      {partForm}
      <div ref={listRef} className={guide.composition} inert={syncing}>
        {error ? (
          <Alert type="error" title={error} action={<Button onClick={refresh}>重试</Button>} />
        ) : (
          <>
            <div className={guide.partsHeader}>
              <span>基础服务{(!loading || syncing) && '（' + rows.length + '）'}</span>
              <Button
                type="primary"
                data-action="create"
                icon={<PlusOutlined />}
                disabled={loading || !options.length}
                onClick={() => openPart('new')}
              >
                新增组成
              </Button>
            </div>
            {loading && !syncing ? (
              <div className={guide.partsLoading}>
                <Spin />
              </div>
            ) : !rows.length ? (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  options.length
                    ? '暂无组成，点击「新增组成」添加基础服务'
                    : '请先在当前业务类型下添加并启用基础服务'
                }
              />
            ) : (
              rows.map((row) => (
                <article className={guide.card} key={row.id}>
                  <div>
                    <div className={guide.identity}>
                      <strong>{row.servItemDisplayName}</strong>
                    </div>
                    {serviceStatus(row.isActived)}
                  </div>
                  {!!row.remark && <p>{String(row.remark)}</p>}
                  <footer>
                    <small>执行顺序 {row.sortIndex ?? '—'}</small>
                    <Actions
                      labels
                      row={row}
                      resource={composition}
                      name={row.servItemDisplayName}
                      edit={() => openPart(String(row.id))}
                      removed={refresh}
                    />
                  </footer>
                </article>
              ))
            )}
            {!loading && rows.length > 0 && !options.length && (
              <p>当前业务类型下暂无可添加的基础服务。</p>
            )}
          </>
        )}
      </div>
    </EditorDrawer>
  )
}
