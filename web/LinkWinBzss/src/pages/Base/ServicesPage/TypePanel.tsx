import { loadOrderDetailTypes } from '@/api/Basc/Option'
import useLanguage from '@shared/i18n/useLanguage'
import { loadCatalog } from '@/api/Base/Services'
import { useCatalogColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'
import { useServiceCatalog } from '@/i18n/serviceLanguage'
import DataList from '@shared/components/DataList'
import { servicePageAfterSave } from '@/components/Resource/serviceList'
import useEditorDrawer from '@shared/components/useEditorDrawer'
import { useMemo, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Segmented, Tag, Empty, Spin, message } from 'antd'
import { ApartmentOutlined } from '@ant-design/icons'
import { ApiError } from '@/api'
import useMediaQuery from '@/components/useMediaQuery'
import { Actions, CatalogEditor } from '@/components/Resource/CatalogControls'
import guide from '@/components/Service/ServicesPage.module.css'
import {
  useCatalogName,
  type Serv1Kind,
  type CatalogRow,
  type Page,
  type Query,
  initialQuery,
  type Catalog,
  useServicePages,
  useAllowedEditor
} from './catalog'
import { Controls, icons, Unavailable } from './Controls'
import { CompositionSettings, Composition } from './Composition'

export function TypePanel({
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
  const navigate = useNavigate()
  const desktop = useEditorDrawer()
  const display = useCatalogName()
  const compact = useMediaQuery('(max-width: 1280px)')
  const { text, catalogs } = useServiceCatalog()
  const { base } = useLanguage()
  const [detailTypes, setDetailTypes] = useState<{ value: number; label: string }[]>()
  const subtypes = resource.area === 'Serv2Type'
  useEffect(() => {
    if (!subtypes) return
    const controller = new AbortController()
    const { signal } = controller
    loadOrderDetailTypes(signal)
      .then((items) => {
        if (signal.aborted) return
        const options = items
          .filter((item) => ['1', '2', '3'].includes(item.itemCode))
          .map((item) => ({
            value: Number(item.itemCode),
            label: item.names?.[base] || item.displayName || item.names?.zh || item.itemCode
          }))
        if (options.length !== 3) throw new Error()
        setDetailTypes(options)
      })
      .catch(() => {
        if (!signal.aborted) message.error(text('Serv2Type.DetailUnavailable'))
      })
    return () => controller.abort()
  }, [subtypes, base, text])
  const detailLabel = (row: CatalogRow) =>
    detailTypes?.find((x) => x.value === row.detailType)?.label ?? '—'
  const formResource = useMemo(
    () =>
      subtypes
        ? {
            ...resource,
            fields: resource.fields.map((field) =>
              field.name === 'detailType' ? { ...field, options: detailTypes } : field
            )
          }
        : resource,
    [subtypes, resource, detailTypes]
  )
  const catalogOptions = catalogs.map((resource) => ({
    label: resource.title,
    value: resource.path,
    icon: icons[resource.area]
  }))
  const changeCatalog = (path: string) => {
    const selected = catalogs.find((c) => c.path === path)
    if (selected) selectResource(selected)
  }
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
  const [settled, setSettled] = useState<{ key: object; error: string }>()
  const requestKey = useMemo(
    () => ({ servKindId, query, navigate, resource, background, text }),
    [servKindId, query, navigate, resource, background, text]
  )
  const loading = servKindId !== undefined && settled?.key !== requestKey
  const error = settled?.key === requestKey ? settled.error : ''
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
    let failure = ''
    loadCatalog(resource, params, signal)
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
          void navigate('/login', { replace: true })
        else failure = reason instanceof Error ? reason.message : text('Serv3Name.Failed')
      })
      .finally(() => {
        if (!signal.aborted) setSettled({ key: requestKey, error: failure })
      })
    return () => controller.abort()
  }, [requestKey, servKindId, query, navigate, resource, background, text])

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
  const columns = useCatalogColumns(resource, usage, detailLabel)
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
          cardClassName={styles.card}
          cardContent={(row, buttons) => (
            <MobileCards
              row={row}
              buttons={buttons}
              usage={productCatalog ? usage(row) : subtypes && <Tag>{detailLabel(row)}</Tag>}
            />
          )}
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
          resource={formResource}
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
