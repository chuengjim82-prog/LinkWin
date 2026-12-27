import { useServiceCatalog } from '@/i18n/serviceLanguage'
import { ServiceTabs } from '@/components/Service/ServiceTabs'
import { serviceOrder } from '@/components/Resource/serviceList'
import useEditorDrawer from '@shared/components/useEditorDrawer'
import { useMemo, useEffectEvent, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Empty, Spin, message } from 'antd'
import { SettingOutlined } from '@ant-design/icons'
import { ApiError } from '@/api'
import DataListLayout from '@shared/components/DataListLayout'
import { Actions, CatalogEditor, Overlay, Pager } from '@/components/Resource/CatalogControls'
import guide from '@/components/Service/ServicesPage.module.css'
import {
  useCatalogName,
  type Serv1Kind,
  type Query,
  initialQuery,
  loadKinds,
  filterKinds,
  useServicePages,
  useAllowedEditor
} from './catalog'
import { Controls, ServiceGuide, Unavailable } from './Controls'
import { TypePanel } from './TypePanel'

export default function ServicesPage() {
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
  const [settled, setSettled] = useState<{ key: object; error: string }>()
  const requestKey = useMemo(() => ({ reload, navigate, text }), [reload, navigate, text])
  const loading = settled?.key !== requestKey
  const error = settled?.key === requestKey ? settled.error : ''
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
    let failure = ''
    loadKinds(signal, text)
      .then((rows) => {
        if (signal.aborted) return
        setKinds(rows)
        applyRows(rows)
      })
      .catch((reason) => {
        if (signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401)
          void navigate('/login', { replace: true })
        else failure = reason instanceof Error ? reason.message : text('Serv1Kind.Failed')
      })
      .finally(() => {
        if (!signal.aborted) setSettled({ key: requestKey, error: failure })
      })
    return () => controller.abort()
  }, [requestKey, reload, navigate, text])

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
