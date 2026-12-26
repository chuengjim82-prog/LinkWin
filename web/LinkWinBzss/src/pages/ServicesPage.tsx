import { useFunctionAccess } from '@shared/useFunctionAccess'
import { useAutoSearch } from '@shared/hooks/useAutoSearch'
import { useServiceText, useServiceCatalog, type ServiceText } from '@/i18n/serviceLanguage'
import BackButton from '@shared/components/BackButton'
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
  AppstoreOutlined,
  ToolOutlined,
  BranchesOutlined,
  QuestionCircleFilled,
  PlusOutlined,
  ApartmentOutlined,
  SettingOutlined,
  SearchOutlined
} from '@ant-design/icons'
import { ApiError, api } from '@/api'
import { loadAll } from '@/api/loadAll'
import DataListLayout from '@shared/components/DataListLayout'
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

async function loadKinds(signal: AbortSignal, text: ServiceText) {
  const kinds: Serv1Kind[] = []
  for (let page = 1; ; page++) {
    const data = await api<Page<Serv1Kind>>(
      `${serv1Kinds.apiRoot}${serv1Kinds.path}?page=${page}&size=200`,
      { signal }
    )
    if (!Number.isSafeInteger(data.total) || data.total < 0 || !Array.isArray(data.items)) {
      throw new Error(text('Serv1Kind.Invalid'))
    }
    kinds.push(...data.items)
    if (kinds.length >= data.total) {
      if (
        kinds.length !== data.total ||
        new Set(kinds.map((kind) => kind.id)).size !== kinds.length
      ) {
        throw new Error(text('Serv1Kind.Changed'))
      }
      return kinds
    }
    if (!data.items.length) throw new Error(text('Serv1Kind.Incomplete'))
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
  searching = false,
  draft,
  setDraft,
  search,
  create
}: {
  onBack?: () => void
  title: string
  disabled: boolean
  searching?: boolean
  draft: string
  setDraft: (value: string) => void
  search: (keyword: string) => void
  create: () => void
}) {
  const { ui, actionName } = useLanguage()
  const text = useServiceText()
  const auto = useAutoSearch(() => search(draft.trim()))
  const can = useFunctionAccess()
  const addButton = can('create') && (
    <Button
      type="primary"
      data-action="create"
      disabled={disabled || searching}
      icon={<PlusOutlined />}
      onClick={create}
      aria-label={actionName(ui('Button.Create'), title)}
    >
      {ui('Button.Create')}
    </Button>
  )
  return (
    <>
      {onBack && (
        <div className={guide.heading}>
          <BackButton aria-label={text('Serv1Kind.Back')} onClick={onBack}>
            {ui('Button.Back')}
          </BackButton>
          <h2>{title}</h2>
          {addButton}
        </div>
      )}
      <form
        className={guide.search}
        onSubmit={(event) => {
          event.preventDefault()
          auto.cancel()
          if (!disabled) search(draft.trim())
        }}
      >
        <Input
          allowClear
          value={draft}
          {...auto.composition}
          onChange={(event) => {
            setDraft(event.target.value)
            auto.schedule(event.target.value)
          }}
          placeholder={onBack ? ui('Form.KindSearch') : ui('Button.KeywordPlaceholder')}
          aria-label={ui('Form.KeywordNamed', { name: title })}
          disabled={disabled}
        />
        <Button
          htmlType="submit"
          disabled={disabled}
          aria-label={actionName(ui('Button.Search'), title)}
          title={ui('Button.Search')}
          icon={<SearchOutlined />}
        />
        {!onBack && addButton}
      </form>
    </>
  )
}

type Catalog = ReturnType<typeof useServiceCatalog>['catalogs'][number]
const icons = {
  Serv3Name: <AppstoreOutlined />,
  Serv4Item: <ToolOutlined />,
  Serv2Type: <BranchesOutlined />
}
function getGuides(text: ServiceText) {
  return {
    [serv3Names.path]: {
      intro: text('Serv3Name.Guide1'),
      example: text('Serv3Name.Guide2'),
      details: [
        [text('Serv3Name.Guide3'), text('Serv3Name.Guide4')],
        [text('Serv3Name.Guide5'), text('Serv3Name.Guide6')]
      ],
      explanation: text('Serv3Name.Guide7'),
      heading: text('Serv3Name.Guide8'),
      steps: [
        text('Serv3Name.Guide9'),
        text('Serv3Name.Guide10'),
        text('Serv3Name.Guide11'),
        text('Serv3Name.Guide12')
      ],
      note: text('Serv3Name.Guide13')
    },
    [serv4Items.path]: {
      intro: text('Serv4Item.Guide1'),
      example: text('Serv4Item.Guide2'),
      details: [
        [text('Serv4Item.Guide3'), text('Serv4Item.Guide4')],
        [text('Serv4Item.Guide5'), text('Serv4Item.Guide6')],
        [text('Serv4Item.Guide7'), text('Serv4Item.Guide8')]
      ],
      explanation: text('Serv4Item.Guide9'),
      heading: text('Serv4Item.Guide10'),
      steps: [text('Serv4Item.Guide11'), text('Serv4Item.Guide12'), text('Serv4Item.Guide13')],
      note: text('Serv4Item.Guide14')
    },
    [serv2Types.path]: {
      intro: text('Serv2Type.Guide1'),
      example: text('Serv2Type.Guide2'),
      details: [
        [text('Serv2Type.Guide3'), text('Serv2Type.Guide4')],
        [text('Serv2Type.Guide5'), text('Serv2Type.Guide6')],
        [text('Serv2Type.Guide7'), text('Serv2Type.Guide8')]
      ],
      explanation: text('Serv2Type.Guide9'),
      heading: text('Serv2Type.Guide10'),
      steps: [text('Serv2Type.Guide11'), text('Serv2Type.Guide12'), text('Serv2Type.Guide13')],
      note: text('Serv2Type.Guide14')
    }
  }
}
function ServiceGuide({ resource }: { resource: Catalog }) {
  const text = useServiceText()
  const content = getGuides(text)[resource.path]
  const [open, setOpen] = useState(false)
  return (
    <>
      <span className={guide.hint}>
        <Button
          size="small"
          type="link"
          icon={<QuestionCircleFilled className={guide.actionIcon} aria-hidden="true" />}
          onClick={() => setOpen(true)}
        >
          {text(`${resource.area}.Guide`)}
        </Button>
      </span>
      <Modal
        title={text(`${resource.area}.GuideTitle`, { name: resource.title })}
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

function Unavailable({ back }: { back: () => void }) {
  const text = useServiceText()
  return (
    <EditorDrawer title={text('Serv3Name.Unavailable')} onCancel={back}>
      <Empty description={text('Serv3Name.Return')} />
    </EditorDrawer>
  )
}

function useAllowedEditor(value: string | null) {
  const can = useFunctionAccess()
  return can(value === 'new' ? 'create' : 'edit') ? value : null
}

export function ServicesPage() {
  const display = useCatalogName()
  const { params, open, back, continueAdding } = useServicePages()
  const choosing = params.has('kinds')
  const editingKind = useAllowedEditor(params.get('kindEdit'))
  const editingItem = useAllowedEditor(params.get('edit'))
  const desktop = useEditorDrawer()
  const detail = !desktop && (!!editingItem || params.has('product'))
  const { text, kind: kindForm, catalogs } = useServiceCatalog()
  const [path, selectPath] = useState(() => params.get('catalog'))
  const resource = catalogs.find((c) => c.path === path) ?? catalogs[0]
  const navigate = useNavigate()
  const [records, setKinds] = useState<Serv1Kind[]>([])
  const kinds = records.map((k) => ({ ...k, displayName: display(k.names) || k.displayName }))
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
      else message.warning(text('Serv1Kind.Missing'))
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
    loadKinds(signal, text)
      .then((rows) => {
        if (signal.aborted) return
        setKinds(rows)
        applyRows(rows)
      })
      .catch((reason) => {
        if (signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401)
          navigate('/login', { replace: true })
        else setError(reason instanceof Error ? reason.message : text('Serv1Kind.Failed'))
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [reload, navigate, text])

  useEffect(() => {
    viewport.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [selected?.id, query, loading, choosing])

  const blocked = loading || !!error
  const kindList = (
    <section hidden={!desktop && !!editingKind} className={guide.kinds} aria-label={kindForm.title}>
      <DataListLayout
        loading={loading}
        interactionBlocked={blocked}
        tableViewportRef={viewport}
        filters={
          <Controls
            title={kindForm.title}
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
                    resource={kindForm}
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
                  description={query.keyword ? text('Serv1Kind.NoMatch') : text('Serv1Kind.None')}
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
            resource={kindForm}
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
          <Unavailable back={back} />
        ))}
      {choosing && kindList}
      <section
        className={detail ? guide.detail : guide.catalog}
        hidden={hideList}
        aria-label={text('Serv3Name.Title')}
      >
        {!detail && !hideList && (
          <div className={guide.switcher}>
            {loading ? (
              <Spin size="small" />
            ) : error ? (
              <Button type="link" onClick={() => setReload({ ...reload })}>
                {text('Serv1Kind.Retry')}
              </Button>
            ) : kinds.length ? (
              <ServiceTabs
                label={kindForm.title}
                panel="service-catalog"
                kinds={kinds}
                selectedId={selected?.id}
                select={(id) => changePage(query, kinds, id)}
              />
            ) : (
              <span>{text('Serv1Kind.None')}</span>
            )}
            <Button
              className={guide.manage}
              type="link"
              icon={<SettingOutlined className={guide.actionIcon} aria-hidden />}
              aria-label={text('Serv1Kind.Manage')}
              onClick={() => open({ kinds: '1' })}
            >
              {text('Serv1Kind.ManageButton')}
            </Button>
            <ServiceGuide resource={resource} />
          </div>
        )}
        <TypePanel
          key={resource.path + selected?.id}
          resource={resource}
          selectResource={(next) => selectPath(next.path)}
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

function ServiceStatus({ active }: { active: boolean }) {
  const text = useServiceText()
  return (
    <Tag color={active ? 'success' : 'default'} variant="filled">
      {text(active ? 'Serv1Kind.isActived' : 'Serv4Item.Disabled')}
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
  resource: Catalog
  selectResource: (resource: Catalog) => void
  kind?: Serv1Kind
  kinds: Serv1Kind[]
  blocked: boolean
  kindsLoading: boolean
  locate: (id: number) => void
}) {
  const { ui } = useLanguage()
  const navigate = useNavigate()
  const desktop = useEditorDrawer()
  const display = useCatalogName()
  const compact = useMediaQuery('(max-width: 1280px)')
  const { text, catalogs } = useServiceCatalog()
  const catalogOptions = catalogs.map((resource) => ({
    label: resource.title,
    value: resource.path,
    icon: icons[resource.area]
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
  const editId = useAllowedEditor(params.get('edit'))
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
          throw new Error(text('Serv3Name.Mismatch'))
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
        else setError(reason instanceof Error ? reason.message : text('Serv3Name.Failed'))
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [servKindId, query, navigate, resource, background, text])

  function actions(row: CatalogRow) {
    return (
      <footer className={desktop ? guide.tableActions : undefined}>
        {resource.area === 'Serv3Name' ? (
          <Button
            size="small"
            type="link"
            aria-label={text('Serv3Name.Parts')}
            icon={<ApartmentOutlined aria-hidden />}
            onClick={() => open({ ...context, product: String(row.id) }, query)}
          >
            {text('Serv3Name.Parts')}
          </Button>
        ) : (
          !desktop &&
          row.sortIndex != null && (
            <small>
              {text(`${resource.area}.sortIndex`)} {String(row.sortIndex)}
            </small>
          )
        )}
        <Actions
          labels={!desktop}
          resource={resource}
          row={row}
          name={display(row.names) || row.displayName}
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
            {text('Serv3Name.isSale')}
          </Tag>
        )}
        {!!row.isBuy && (
          <Tag color="cyan" variant="filled">
            {text('Serv3Name.isBuy')}
          </Tag>
        )}
        {!row.isSale && !row.isBuy && text('Serv3Name.Unset')}
      </div>
    )
  }
  const empty = (
    <Empty
      image={Empty.PRESENTED_IMAGE_SIMPLE}
      description={query.keyword ? text('Serv3Name.NoMatch') : text(`${resource.area}.Empty`)}
    />
  )

  const productCatalog = resource.area === 'Serv3Name'
  const columns = resource.columns
    .filter(({ dataIndex }) => dataIndex !== 'isBuy')
    .map(({ dataIndex: key, title }) => ({
      key,
      title:
        key === 'isSale'
          ? text('Serv3Name.Usage')
          : key === 'isActived'
            ? ui('Form.Status')
            : title,
      width: ({ code: 112, isSale: 136, sortIndex: 76, isActived: 88 } as Record<string, number>)[
        key
      ],
      render: (row: CatalogRow) =>
        key === 'names' ? (
          <MultiLangText value={row.names} mode="subtitle" />
        ) : key === 'isSale' ? (
          usage(row)
        ) : key === 'isActived' ? (
          <ServiceStatus active={!!row.isActived} />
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
          aria-label={text('Serv3Name.Category')}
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
              disabled={!kind || blocked}
              searching={loading && !background}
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
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={text('Serv1Kind.Choose')}
                  />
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
                  <ServiceStatus active={!!row.isActived} />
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
        (loading || kindsLoading ? <Spin /> : <Unavailable back={back} />)}
      {editId && editing !== undefined && (
        <CatalogEditor
          resource={resource}
          editing={editing}
          defaults={{ servKindId }}
          moreFields={productCatalog ? ['isSale', 'isBuy', 'isActived', 'remark'] : undefined}
          extraField={
            resource.area === 'Serv3Name'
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

function compositionForm(text: ServiceText): ResourceFormDef {
  return {
    title: text('Serv3Name.PartTitle'),
    path: '/base/services',
    fields: [
      {
        name: 'servItemId',
        label: text('Serv4Item.Title'),
        control: 'optionType',
        type: 'number',
        required: true
      },
      { name: 'sortIndex', label: text('Serv3Name.Sequence'), type: 'number', required: true },
      { name: 'isActived', label: text('Serv3Name.isActived'), type: 'bool', defaultValue: true },
      { name: 'remark', label: text('Serv3Name.remark'), type: 'textarea' }
    ]
  }
}
type Part = {
  servItemNames?: Names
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
  const { ui } = useLanguage()
  const text = useServiceText()
  const display = useCatalogName()
  const itemName = useEffectEvent((i: CatalogRow) => display(i.names) || i.displayName)
  const loadFailed = useEffectEvent(() => ui('Message.LoadFailed'))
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
          throw new Error(text('Serv3Name.WrongProduct'))
        const original = rows.filter((r) => r.isActived).map((r) => r.servItemId)
        const options = items
          .filter((i) => i.isActived || original.includes(i.id))
          .map((i) => ({
            value: i.id,
            name: itemName(i),
            label:
              itemName(i) +
              '（' +
              i.code +
              '）' +
              (i.isActived ? '' : '（' + text('Serv4Item.Disabled') + '）')
          }))
        for (const id of original) {
          if (!options.some((o) => o.value === id))
            options.push({
              value: id,
              name: text('Serv4Item.Unavailable', { id }),
              label: text('Serv4Item.Unavailable', { id })
            })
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
            error: error instanceof Error ? error.message : loadFailed()
          })
      })
    return () => controller.abort()
  }, [requested, kindId, productId, version, navigate, text])

  const current = data && data.kindId === kindId && data.version === version ? data : undefined
  const selected =
    current?.options.filter((option) => (value ?? current.original).includes(option.value)) ?? []
  const hint = !kindId
    ? text('Serv1Kind.Choose')
    : current?.error
      ? ui('Message.LoadFailed')
      : requested && !current
        ? ui('Message.LoadingHint')
        : text('Serv3Name.NotSelected')
  return (
    <div className={common.settings}>
      <FormSection
        title={text('Serv3Name.Composition')}
        expandText={text('Serv3Name.Adjust')}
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
        <fieldset aria-label={text('Serv3Name.Composition')}>
          {!kindId ? (
            text('Serv1Kind.Choose')
          ) : !data || data.kindId !== kindId || data.version !== version ? (
            <Spin size="small" />
          ) : data.error ? (
            <Alert
              type="error"
              title={data.error}
              action={
                <Button onClick={() => setVersion(version + 1)}>{ui('Button.TryAgain')}</Button>
              }
            />
          ) : !data.options.length ? (
            text('Serv4Item.None')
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
  const text = useServiceText()
  const display = useCatalogName()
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
      message.success(text('Serv3Name.Added', { count: ids.length }))
      saved(keepAdding && ids.length < options.length)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) navigate('/login', { replace: true })
      else setFailure(error instanceof Error ? error.message : text('Serv3Name.AddFailed'))
    } finally {
      setSaving(false)
    }
  }
  return (
    <EditorDrawer
      title={text('Serv3Name.AddParts')}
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
          {ids.length ? text('Serv3Name.AddCount', { count: ids.length }) : text('Serv3Name.Add')}
        </Button>
      }
    >
      <div>
        <p>
          {text('Serv3Name.Instructions', {
            name: display(product.names ?? {}) || product.displayName
          })}
        </p>
        <div className={common.settings}>
          <Checkbox.Group<number>
            aria-label={text('Serv4Item.Title')}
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
  const can = useFunctionAccess()
  const { ui } = useLanguage()
  const loadFailed = useEffectEvent(() => ui('Message.LoadFailed'))
  const navigate = useNavigate()
  const text = useServiceText()
  const display = useCatalogName()
  const composition = compositionForm(text)
  const [rows, setRows] = useState<Part[]>([])
  const [items, setItems] = useState<CatalogRow[]>([])
  const { params, open, back, continueAdding } = useServicePages()
  const desktop = useEditorDrawer()
  const partId = useAllowedEditor(params.get('part'))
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
          throw new Error(text('Serv3Name.WrongProduct'))
        setRows(parts)
        setItems(options)
      })
      .catch((e) => {
        if (signal.aborted) return
        if (e instanceof ApiError && e.status === 401) navigate('/login', { replace: true })
        else setError(e instanceof Error ? e.message : loadFailed())
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [product.id, product.servKindId, navigate, request, text])
  const options = items
    .filter(
      (i) =>
        i.id === editing?.servItemId ||
        (i.isActived && !rows.some((r) => r.isActived && r.servItemId === i.id))
    )
    .map((i) => ({
      value: i.id,
      label: (display(i.names ?? {}) || i.displayName) + '（' + i.code + '）'
    }))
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
    if (!editing) return <Unavailable back={back} />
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
            servItemNames: item.names,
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
      title={(display(product.names ?? {}) || product.displayName) + ' · ' + composition.title}
      onCancel={close}
      drawerWithoutSubmit
      width={640}
    >
      {partForm}
      <div ref={listRef} className={guide.composition} inert={syncing}>
        {error ? (
          <Alert
            type="error"
            title={error}
            action={<Button onClick={refresh}>{ui('Button.TryAgain')}</Button>}
          />
        ) : (
          <>
            <div className={guide.partsHeader}>
              <span>
                {text('Serv4Item.Title')}
                {(!loading || syncing) && '（' + rows.length + '）'}
              </span>
              {can('create') && (
                <Button
                  type="primary"
                  data-action="create"
                  icon={<PlusOutlined />}
                  disabled={loading || !options.length}
                  onClick={() => openPart('new')}
                >
                  {text('Serv3Name.NewPart')}
                </Button>
              )}
            </div>
            {loading && !syncing ? (
              <div className={guide.partsLoading}>
                <Spin />
              </div>
            ) : !rows.length ? (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  options.length ? text('Serv3Name.EmptyParts') : text('Serv3Name.EnableFirst')
                }
              />
            ) : (
              rows.map((row) => (
                <article className={guide.card} key={row.id}>
                  <div>
                    <div className={guide.identity}>
                      <strong>{display(row.servItemNames ?? {}) || row.servItemDisplayName}</strong>
                    </div>
                    <ServiceStatus active={row.isActived} />
                  </div>
                  {!!row.remark && <p>{String(row.remark)}</p>}
                  <footer>
                    <small>
                      {text('Serv3Name.Sequence')} {row.sortIndex ?? '—'}
                    </small>
                    <Actions
                      labels
                      row={row}
                      resource={composition}
                      name={display(row.servItemNames ?? {}) || row.servItemDisplayName}
                      edit={() => openPart(String(row.id))}
                      removed={refresh}
                    />
                  </footer>
                </article>
              ))
            )}
            {!loading && rows.length > 0 && !options.length && <p>{text('Serv3Name.NoMore')}</p>}
          </>
        )}
      </div>
    </EditorDrawer>
  )
}
