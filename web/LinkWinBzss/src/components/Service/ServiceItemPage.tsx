import { loadResourcePage, resourcePath } from '@/api/Common/Resource'
import { loadServiceCatalog } from '@/api/Base/ServiceCatalog'
import type { ServiceItem } from '@/types/Base/ServiceCatalog'
import type { ResourceRow } from '@/types/Common/Resource'
import { useServiceText } from '@/i18n/serviceLanguage'
import useLanguage from '@shared/i18n/useLanguage'
import SearchBar from '@shared/components/SearchBar'
import DataList from '@shared/components/DataList'
import { servicePageAfterSave } from '@/components/Resource/serviceList'
import { typeLabel } from './serviceItemCatalog'
import { useMemo, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Empty, Select, Tag, message } from 'antd'
import { ApiError } from '@/api'
import type { ResourceDef } from '@/resources'
import { Actions, Overlay, CatalogEditor } from '@/components/Resource/CatalogControls'
import { ServiceTabs } from './ServiceTabs'
import guide from './ServicesPage.module.css'
import styles from './ServiceItemPage.module.css'

export type ServiceRow = { id: number; servItemId: number } & ResourceRow
type Props<T extends ServiceRow> = {
  label: string
  moreFields?: string[]
  resource: ResourceDef
  listPath?: string
  generalLabel?: string
  renderCreate?: (
    service: ServiceItem,
    close: () => void,
    saved: () => void,
    options: ServiceItem[]
  ) => React.ReactNode
  feeItemOptions?: (
    service: ServiceItem,
    editing: T | null
  ) => { value: number; label: string; searchText: string; disabled?: boolean }[]
  name: (row: T) => string
  statusName?: (row: T) => string
  widths: Record<string, number>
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
  const [keyword, setKeyword] = useState('')
  const [subtype, setSubtype] = useState<number>()
  return (
    <ServiceCatalog
      title={props.resource.title}
      onKindChange={() => setSubtype(undefined)}
      includeAll={!!props.generalLabel}
      generalLabel={props.generalLabel}
    >
      {(type, types, locate, all) => (
        <ServicePanel
          key={type.servKindId + ':' + type.id}
          {...props}
          type={type}
          types={types}
          locate={locate}
          all={all}
          keyword={keyword}
          subtype={subtype}
          setSubtype={setSubtype}
          rememberSearch={props.generalLabel ? setKeyword : undefined}
        />
      )}
    </ServiceCatalog>
  )
}

export function ServiceCatalog({
  title,
  onKindChange,
  includeSubtypes = false,
  includeAll = false,
  generalLabel,
  children
}: {
  title: string
  onKindChange?: () => void
  includeSubtypes?: boolean
  includeAll?: boolean
  generalLabel?: string
  children: (
    selected: ServiceItem,
    types: ServiceItem[],
    locate: (id: number) => void,
    all: boolean,
    subtypes: ServiceItem[]
  ) => React.ReactNode
}) {
  const navigate = useNavigate()
  const [catalog, setCatalog] = useState<Awaited<ReturnType<typeof loadServiceCatalog>>>()
  const { ui, langCode, defaultCode } = useLanguage()
  const text = useServiceText()
  const label = text('Serv4Item.Title')
  const [kindId, setKindId] = useState<number>()
  const [selectedId, setSelectedId] = useState<number>()
  const [version, setVersion] = useState(0)
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    loadServiceCatalog(signal, text, includeSubtypes)
      .then((rows) => {
        if (!signal.aborted) setCatalog(rows)
      })
      .catch((reason) => {
        if (signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401)
          void navigate('/login', { replace: true })
        else
          setError(
            reason instanceof Error ? reason.message : text('Serv3Name.LoadFailed', { name: label })
          )
      })
    return () => controller.abort()
  }, [version, navigate, includeSubtypes, label, text])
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
  const localName = (row: { names?: Record<string, string | null>; displayName: string }) =>
    row.names?.[langCode] || row.names?.[defaultCode] || row.names?.zh || row.displayName
  const kinds = catalog.kinds.map((row) => ({ ...row, displayName: localName(row) }))
  const byId = new Map(kinds.map((row) => [row.id, row.displayName]))
  const localize = (row: ServiceItem) => ({
    ...row,
    displayName: localName(row),
    servKindDisplayName: byId.get(row.servKindId) || row.servKindDisplayName
  })
  const types = catalog.types.map(localize)
  const activeKind = kindId ?? kinds[0]?.id
  const items = types.filter((item) => item.servKindId === activeKind)
  const kind = kinds.find((entry) => entry.id === activeKind)
  // 存在「通用」或「未指定」页签时，0 对应真实筛选值，-1 仅表示「全部」。
  const allId = generalLabel ? -1 : 0
  const virtualItem = (id: number, displayName: string): ServiceItem => ({
    id,
    code: '',
    displayName,
    servKindId: activeKind,
    servKindCode: kind?.code ?? '',
    servKindDisplayName: kind?.displayName ?? '',
    isActived: kind?.isActived !== false
  })
  if (generalLabel && kind) items.push(virtualItem(0, generalLabel))
  const tabs = includeAll && kind ? [virtualItem(allId, ui('Form.All')), ...items] : items
  const selected = tabs.find((item) => item.id === selectedId) ?? tabs[0]
  const all = includeAll && selected?.id === allId
  return (
    <section className={guide.catalog} aria-label={title}>
      {kinds.length > 0 && (
        <div
          className={[guide.switcher, styles.tabs, generalLabel && styles.withGeneral]
            .filter(Boolean)
            .join(' ')}
        >
          <ServiceTabs
            label={text('Serv1Kind.Title')}
            panel="service-item-services"
            kinds={kinds}
            selectedId={activeKind}
            select={(id) => {
              if (id === activeKind) return
              onKindChange?.()
              setKindId(id)
              if (generalLabel) setSelectedId(undefined)
            }}
          />
          <div
            id="service-item-services"
            role="tabpanel"
            aria-labelledby={'service-item-services-tab-' + activeKind}
            className={styles.services}
          >
            {selected ? (
              <ServiceTabs
                label={label}
                panel="service-item-list"
                kinds={tabs}
                selectedId={selected.id}
                select={setSelectedId}
              />
            ) : (
              <span>{text('Serv3Name.NoEntries', { name: label })}</span>
            )}
          </div>
        </div>
      )}
      {selected ? (
        children(
          selected,
          generalLabel ? items : types,
          (id) => {
            if (includeAll && id === 0) {
              setSelectedId(0)
              return
            }
            const target = types.find((item) => item.id === id)
            if (!target) {
              message.warning(text('Serv3Name.MissingTarget', { name: label }))
              return
            }
            setKindId(target.servKindId)
            setSelectedId(id)
          },
          all,
          catalog.subtypes.filter((row) => row.servKindId === activeKind).map(localize)
        )
      ) : (
        <Empty
          className={styles.empty}
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={
            kinds.length ? text('Serv3Name.NoServices', { name: label }) : text('Serv1Kind.None')
          }
        />
      )}
    </section>
  )
}

function ServicePanel<T extends ServiceRow>({
  label,
  moreFields,
  resource,
  listPath = resource.path,
  renderCreate,
  feeItemOptions,
  name,
  statusName,
  details,
  widths,
  savedRow,
  generalLabel,
  all,
  keyword,
  subtype,
  setSubtype,
  rememberSearch,
  type,
  types,
  locate
}: Props<T> & {
  all: boolean
  keyword: string
  subtype: number | undefined
  setSubtype: (id: number | undefined) => void
  rememberSearch?: (keyword: string) => void
  type: ServiceItem
  types: ServiceItem[]
  locate: (id: number) => void
}) {
  const { ui } = useLanguage()
  const text = useServiceText()
  const area = resource.key === 'serv4-item-attns' ? 'Serv4ItemAttn' : 'Serv4ItemCost'
  const navigate = useNavigate()
  const [draft, setDraft] = useState(keyword)
  const queryRef = useRef<HTMLButtonElement>(null)
  const subtypes = resource.fields
    .find((field) => field.name === 'servTypeId')
    ?.options?.filter((option) => option.value === 0 || option.servKindId === type.servKindId)
  const itemId = type.id
  const kindId = generalLabel ? type.servKindId : undefined
  const serviceName = (row: T) =>
    types.find((s) => s.id === row.servItemId)?.displayName || '#' + row.servItemId
  const [{ query, background }, setRequest] = useState({
    query: { ...initialQuery, keyword },
    background: false
  })
  const setQuery = (next: Query) => setRequest({ query: next, background: false })
  const syncPage = () => setRequest({ query: { ...query }, background: true })
  const [data, setData] = useState<Page<T>>({ items: [], total: 0 })
  const [editing, setEditing] = useState<T | null>()
  const [settled, setSettled] = useState<{ key: object; error: string }>()
  const requestKey = useMemo(
    () => ({
      itemId,
      kindId,
      subtype,
      query,
      navigate,
      background,
      label,
      apiRoot: resource.apiRoot,
      listPath,
      text
    }),
    [itemId, kindId, subtype, query, navigate, background, label, resource.apiRoot, listPath, text]
  )
  const loading = settled?.key !== requestKey
  const error = settled?.key === requestKey ? settled.error : ''
  const viewport = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const params = new URLSearchParams({
      page: String(query.page),
      size: String(query.size)
    })
    if (kindId !== undefined) params.set('servKindId', String(kindId))
    if (subtype !== undefined) params.set('servTypeId', String(subtype))
    if (!all) params.set('servItemId', String(itemId))
    if (query.keyword) params.set('keyword', query.keyword)
    let failure = ''
    loadResourcePage<T>(resourcePath({ apiRoot: resource.apiRoot, path: listPath }), params, signal)
      .then((page) => {
        if (signal.aborted) return
        if (
          page.items.some(
            (item) =>
              (kindId !== undefined && item.servKindId !== kindId) ||
              (subtype !== undefined && item.servTypeId !== subtype) ||
              (!all && item.servItemId !== itemId)
          )
        ) {
          throw new Error(text('Serv3Name.WrongService', { name: label }))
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
          void navigate('/login', { replace: true })
        else
          failure =
            reason instanceof Error ? reason.message : text('Serv3Name.LoadFailed', { name: label })
      })
      .finally(() => {
        if (!signal.aborted) setSettled({ key: requestKey, error: failure })
      })
    return () => controller.abort()
  }, [
    requestKey,
    itemId,
    kindId,
    subtype,
    all,
    query,
    navigate,
    background,
    label,
    resource.apiRoot,
    listPath,
    text
  ])

  function search(value: string) {
    rememberSearch?.(value)
    setQuery({ ...query, keyword: value, page: 1 })
  }
  const busy = loading && !background
  const empty = !busy && !error && (
    <Empty
      className={styles.empty}
      image={Empty.PRESENTED_IMAGE_SIMPLE}
      description={text(
        query.keyword || subtype !== undefined
          ? `${area}.NoMatch`
          : all
            ? `${area}.EmptyKind`
            : `${area}.Empty`
      )}
    />
  )
  function actions(row: T, mobile: boolean) {
    return (
      <Actions
        labels={mobile}
        resource={resource}
        row={row}
        name={name(row)}
        edit={() => setEditing(row)}
        removed={syncPage}
      />
    )
  }
  const columns = resource.columns.map(({ dataIndex, title }) => ({
    key: dataIndex,
    title,
    width: widths[dataIndex] ?? 110,

    render: (row: T) => {
      const value = row[dataIndex]

      if (dataIndex === 'servStatusId' && statusName) return <bdi>{statusName(row)}</bdi>
      if (dataIndex === 'payType' || dataIndex === 'servTypeId')
        return (
          resource.fields
            .find((field) => field.name === dataIndex)
            ?.options?.find((option) => option.value === value)?.label ??
          (typeof value === 'number' ? String(value) : '—')
        )
      if (dataIndex === 'names') return <bdi dir="auto">{name(row)}</bdi>
      if (dataIndex === 'attnType')
        return <bdi dir="ltr">{typeof value === 'string' ? value : '—'}</bdi>
      if (dataIndex === 'feeItemId') return name(row)
      if (dataIndex === 'isRequired')
        return (
          <Tag color={value ? 'blue' : undefined}>
            {text(value ? 'Serv4ItemCost.Required' : 'Serv4ItemCost.Optional')}
          </Tag>
        )
      if (typeof value === 'boolean') return value ? ui('Form.Yes') : ui('Form.No')
      return typeof value === 'string' || typeof value === 'number' ? String(value) : '—'
    }
  }))
  if (all)
    columns.splice(1, 0, {
      key: 'servItemId',
      title: text(`${area}.servItemId`),
      width: 140,
      render: serviceName
    })
  return (
    <section
      id="service-item-list"
      role="tabpanel"
      aria-labelledby={'service-item-list-tab-' + itemId}
      className={guide.detail + ' ' + styles.panel}
    >
      <DataList<T>
        loading={busy}
        interactionBlocked={busy || !!error}
        tableViewportRef={viewport}
        focusReturnRef={queryRef}
        filters={
          <SearchBar
            compact
            queryRef={queryRef}
            label={label}
            value={draft}
            onChange={setDraft}
            onSearch={search}
            loading={busy}
            onCreate={() => setEditing(null)}
            createDisabled={loading || !!error}
          >
            {area === 'Serv4ItemAttn' && (
              <Select<number>
                className={styles.subtype}
                aria-label={text('Serv4ItemAttn.servTypeId')}
                value={subtype ?? -1}
                popupMatchSelectWidth={220}
                loading={!subtypes}
                options={[
                  { value: -1, label: text('Serv4ItemAttn.AllTypes') },
                  ...(subtypes ?? []).map((option) => ({
                    value: Number(option.value),
                    label: option.label
                  }))
                ]}
                onChange={(value) => {
                  setSubtype(value === -1 ? undefined : value)
                  search(draft.trim())
                }}
              />
            )}
          </SearchBar>
        }
        dataSource={data.items}
        columns={columns}
        actions={actions}
        actionWidth={104}
        empty={empty}
        cardClassName={guide.card}
        cardLabel={name}
        cardContent={(row, buttons) => (
          <>
            {details(row)}
            {all && (
              <p>
                {text(`${area}.servItemId`)} · <bdi>{serviceName(row)}</bdi>
              </p>
            )}
            {typeof row.remark === 'string' && row.remark && <p>{row.remark}</p>}
            <footer>
              <small>
                {text(`${area}.sortIndex`)}{' '}
                {typeof row.sortIndex === 'number' ? row.sortIndex : '—'}
              </small>
              {buttons}
            </footer>
          </>
        )}
        page={{
          current: query.page,
          size: query.size,
          total: data.total,
          compact: true,
          onChange: (page, size) => setQuery({ ...query, page, size })
        }}
        error={error}
        retry={() => setQuery({ ...query })}
      />
      {editing === null && renderCreate
        ? renderCreate(
            type,
            () => setEditing(undefined),
            () => {
              setEditing(undefined)
              syncPage()
            },
            all ? types : []
          )
        : editing !== undefined && (
            <CatalogEditor
              moreFields={moreFields}
              feeItemOptions={
                feeItemOptions &&
                ((id) => {
                  const service = types.find((x) => x.id === id)
                  return service ? feeItemOptions(service, editing) : []
                })
              }
              mobileDrawer
              resource={resource}
              editing={editing}
              defaults={{
                servItemId: all ? (types[0]?.id ?? 0) : itemId,
                ...(area === 'Serv4ItemAttn' && { servTypeId: subtype ?? 0 })
              }}
              fixedValues={kindId === undefined ? undefined : { servKindId: kindId }}
              typeOptions={types.map((row) => ({ value: row.id, label: typeLabel(row) }))}
              onCancel={() => setEditing(undefined)}
              onSaved={(id, body, keepAdding) => {
                setEditing(keepAdding ? null : undefined)
                if (
                  all &&
                  area === 'Serv4ItemCost' &&
                  (body.servItemId !== editing?.servItemId || body.sortIndex !== editing?.sortIndex)
                ) {
                  syncPage()
                  return
                }
                if (!all && typeof body.servItemId === 'number' && body.servItemId !== itemId) {
                  if (keepAdding) syncPage()
                  else locate(body.servItemId)
                  return
                }
                if (subtype !== undefined && body.servTypeId !== subtype) {
                  syncPage()
                  return
                }
                const row = savedRow(
                  id,
                  kindId === undefined ? body : { ...body, servKindId: kindId },
                  editing
                )
                const next = row && servicePageAfterSave(data, query, editing, row)
                if (next) setData(next)
                else syncPage()
              }}
            />
          )}
    </section>
  )
}
