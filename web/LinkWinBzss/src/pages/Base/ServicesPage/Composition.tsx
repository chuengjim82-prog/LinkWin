import { useFunctionAccess } from '@shared/useFunctionAccess'
import { useServiceText, type ServiceText } from '@/i18n/serviceLanguage'
import useLanguage from '@shared/i18n/useLanguage'
import ContinueAdding from '@shared/components/ContinueAdding'
import { serviceOrder } from '@/components/Resource/serviceList'
import FormSection from '@shared/components/FormSection'
import EditorDrawer from '@shared/components/EditorDrawer'
import useEditorDrawer from '@shared/components/useEditorDrawer'
import { useEffectEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Checkbox, Form, Alert, Tag, Empty, Spin, message } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import { ApiError, api } from '@/api'
import { loadAll } from '@/api/loadAll'
import { type ResourceFormDef } from '@/resources'
import { Actions, CatalogEditor } from '@/components/Resource/CatalogControls'
import common from '@/components/Resource/ResourcePage.module.css'
import guide from '@/components/Service/ServicesPage.module.css'
import {
  type Names,
  useCatalogName,
  type CatalogRow,
  useServicePages,
  useAllowedEditor
} from './catalog'
import { Unavailable, ServiceStatus } from './Controls'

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

export function CompositionSettings({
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

export function Composition({ product, close }: { product: CatalogRow; close: () => void }) {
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
