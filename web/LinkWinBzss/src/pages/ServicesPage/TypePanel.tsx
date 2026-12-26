import { useServiceCatalog } from '@/i18n/serviceLanguage'
import MultiLangText from '@shared/components/MultiLangText'
import useLanguage from '@shared/i18n/useLanguage'
import DataList from '@shared/components/DataList'
import { servicePageAfterSave } from '@/components/Resource/serviceList'
import useEditorDrawer from '@shared/components/useEditorDrawer'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Segmented, Tag, Empty, Spin } from 'antd'
import { ApartmentOutlined } from '@ant-design/icons'
import { ApiError, api } from '@/api'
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
import { Controls, icons, Unavailable, ServiceStatus } from './Controls'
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
