import MultiLangText from '@shared/components/MultiLangText'
import useLanguage from '@shared/i18n/useLanguage'
import DataList from '@shared/components/DataList'
import { servicePageAfterSave } from './serviceList'
import { useEffectEvent, useLayoutEffect, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Empty, Input, message } from 'antd'
import { UnorderedListOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons'
import EditorDrawer from '@shared/components/EditorDrawer'
import useEditorDrawer from '@shared/components/useEditorDrawer'
import { ApiError, api } from '@/api'
import useMediaQuery from '@/components/useMediaQuery'
import { optionItems, optionKinds } from '@/resources'
import { Actions, CatalogEditor } from './CatalogControls'
import guide from './ServicesPage.module.css'
import styles from './OptionsPage.module.css'

export type OptionNames = {
  nameCn: string
  nameEn?: string | null
  nameAr?: string | null
}
export type OptionType = {
  nameLtId?: number | null
  names: Record<string, string | null>
  id: number
  kindCode: string
  sortIndex: number
  remark?: string | null
  creatorNic?: string
  updaterNic?: string
  deleterNic?: string
}
export type OptionItem = OptionNames & {
  id: number
  kindId: number
  itemCode: string
  sortIndex: number
  remark?: string | null
}
type Page<T> = { items: T[]; total: number }
type Query = { keyword: string; page: number; size: number }
const initialQuery: Query = { keyword: '', page: 1, size: 20 }

async function loadTypes(signal: AbortSignal) {
  // 类别分页、表单搜索和跨页定位共用完整的类别列表。选项项目始终由后端按类别分页。
  const types: OptionType[] = []
  for (let page = 1; ; page++) {
    const data = await api<Page<OptionType>>(`/bzss/api${optionKinds.path}?page=${page}&size=200`, {
      signal
    })
    if (!Number.isSafeInteger(data.total) || data.total < 0 || !Array.isArray(data.items)) {
      throw new Error('选项类别列表格式不正确')
    }
    types.push(...data.items)
    if (types.length >= data.total) {
      if (
        types.length !== data.total ||
        new Set(types.map((type) => type.id)).size !== types.length
      ) {
        throw new Error('选项类别已发生变化，请重新加载')
      }
      return types
    }
    if (!data.items.length) throw new Error('选项类别列表不完整')
  }
}

function filterTypes(types: OptionType[], keyword: string) {
  if (!keyword) return types
  const text = keyword.toLowerCase()
  return types.filter((type) =>
    [
      ...Object.values(type.names),
      type.kindCode,
      type.remark,
      type.creatorNic,
      type.updaterNic,
      type.deleterNic
    ].some((value) => value?.toLowerCase().includes(text))
  )
}

function useOptionPages() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const { state } = useLocation()
  const kind = params.get('kind')
  const edit = params.get('edit')
  function openItems(id: number, replace = false) {
    setParams({ kind: String(id) }, { replace, state: { optionPage: true } })
  }
  function openEditor(id: number | 'new', query: Query) {
    const next = new URLSearchParams(params)
    next.set('edit', String(id))
    setParams(next, { state: { optionPage: true, query } })
  }
  function back() {
    if (state?.optionPage) navigate(-1)
    else setParams(kind && edit ? { kind } : {}, { replace: true })
  }
  return {
    kind,
    edit,
    continueAdding: () => {
      if (edit !== 'new') {
        const next = new URLSearchParams(params)
        next.set('edit', 'new')
        setParams(next, { replace: true, state })
      }
    },
    openItems,
    openEditor,
    back,
    initial: (state?.query as Query | undefined) ?? initialQuery
  }
}

function optionNames(values: Record<string, unknown>) {
  const text = (v: unknown) => (typeof v === 'string' ? v : null)
  return { nameEn: text(values.nameEn), nameAr: text(values.nameAr), remark: text(values.remark) }
}

function OptionMeta({ code, names }: { code: string; names: OptionNames }) {
  return (
    <div className={guide.meta}>
      <small>
        <bdi>{code}</bdi>
        {names.nameEn && (
          <>
            {' '}
            · <bdi lang="en">{names.nameEn}</bdi>
          </>
        )}
        {names.nameAr && (
          <>
            {' '}
            ·{' '}
            <bdi lang="ar" dir="rtl">
              {names.nameAr}
            </bdi>
          </>
        )}
      </small>
    </div>
  )
}

function useKindName() {
  const { langCode, defaultCode } = useLanguage()
  return (row: OptionType) =>
    row.names[langCode] || row.names[defaultCode] || row.names.zh || row.kindCode
}

function optionValue(row: OptionType | OptionItem, field: string) {
  if (field === 'kindCode' || field === 'itemCode')
    return 'kindCode' in row ? row.kindCode : row.itemCode
  if (field === 'sortIndex' || field === 'remark') return row[field]
  if ('kindCode' in row) {
    if (field === 'names')
      return <MultiLangText value={row.names} mode="subtitle" empty={row.kindCode} />
  } else if (field === 'nameCn' || field === 'nameEn' || field === 'nameAr') return row[field]
}
function OptionList({
  items = false,
  query,
  change,
  loading,
  background = false,
  error,
  retry,
  total,
  rows,
  removed,
  viewport
}: {
  items?: boolean
  query: Query
  change: (query: Query) => void
  background?: boolean
  loading: boolean
  error: string
  retry: () => void
  total: number
  rows: (OptionType | OptionItem)[]
  removed: () => void
  viewport: React.RefObject<HTMLDivElement | null>
}) {
  const kindName = useKindName()
  const { openEditor, openItems } = useOptionPages()
  const compact = useMediaQuery('(max-width: 1100px)')
  const resource = items ? optionItems : optionKinds
  const { title } = resource
  const [draft, setDraft] = useState(query.keyword)
  const [keyword, setKeyword] = useState(query.keyword)
  if (keyword !== query.keyword) {
    setKeyword(query.keyword)
    setDraft(query.keyword)
  }
  const blocked = loading || !!error
  const empty = !blocked && (
    <Empty
      image={Empty.PRESENTED_IMAGE_SIMPLE}
      description={(query.keyword ? '未找到匹配的' : '暂无') + title}
    />
  )
  function actions(row: OptionType | OptionItem, mobile: boolean) {
    return (
      <Actions
        labels={mobile}
        resource={resource}
        row={row}
        name={'kindCode' in row ? kindName(row) : row.nameCn}
        edit={() => openEditor(row.id, query)}
        removed={removed}
      />
    )
  }
  function itemButton(row: OptionType) {
    return (
      <Button
        type="link"
        size="small"
        icon={<UnorderedListOutlined />}
        aria-label={'选项项目 ' + kindName(row)}
        onClick={() => openItems(row.id)}
      >
        项目
      </Button>
    )
  }
  function search(value: string) {
    change({ ...query, keyword: value, page: 1 })
  }
  return (
    <section
      className={guide.catalog + ' ' + styles.items + ' ' + styles.optionList}
      aria-label={title}
    >
      <DataList<OptionType | OptionItem>
        loading={loading && !background}
        interactionBlocked={blocked}
        tableViewportRef={viewport}
        filters={
          <>
            <div className={guide.heading}>
              <h2>{items ? (blocked ? '项目列表' : '项目列表（' + total + '）') : title}</h2>
              <Button
                type="primary"
                data-action="create"
                icon={<PlusOutlined />}
                disabled={blocked}
                aria-label={'新增' + title}
                onClick={() => openEditor('new', query)}
              >
                {items ? '新增项目' : '新增类别'}
              </Button>
            </div>
            <form
              className={guide.search}
              onSubmit={(event) => {
                event.preventDefault()
                if (!blocked) search(draft.trim())
              }}
            >
              <Input
                allowClear
                value={draft}
                disabled={blocked}
                aria-label={title + '关键字'}
                placeholder={items ? '搜索项目名称或编码' : '搜索类别名称或编码'}
                onChange={(event) => {
                  setDraft(event.target.value)
                  if (!event.target.value) search('')
                }}
              />
              <Button
                htmlType="submit"
                disabled={blocked}
                icon={<SearchOutlined />}
                title="查询"
                aria-label={'查询' + title}
              />
            </form>
          </>
        }
        dataSource={rows}
        empty={empty}
        tableWidth={items ? 840 : 900}
        columns={resource.fields
          .filter((f) => f.name !== 'kindId')
          .map((f) => ({
            key: f.name,
            title: f.label,
            width: f.type === 'number' ? 76 : f.name.endsWith('Code') ? 116 : undefined,
            render: (row) => optionValue(row, f.name)
          }))}
        actionWidth={items ? 100 : 160}
        actions={(row, mobile) => (
          <>
            {!mobile && 'kindCode' in row && itemButton(row)}
            {actions(row, mobile)}
          </>
        )}
        cardClassName={guide.card}
        cardContent={(row, buttons) => {
          const category = 'kindCode' in row
          return (
            <>
              <div>
                <div className={guide.identity}>
                  {category ? (
                    <MultiLangText value={row.names} mode="subtitle" empty={row.kindCode} />
                  ) : (
                    <strong>{row.nameCn}</strong>
                  )}
                </div>
                {category && <small>排序 {row.sortIndex}</small>}
              </div>
              {category ? (
                <small>
                  <bdi>{row.kindCode}</bdi>
                </small>
              ) : (
                <OptionMeta code={row.itemCode} names={row} />
              )}
              {row.remark && <p>{row.remark}</p>}
              <footer>
                {category ? itemButton(row) : <small>排序 {row.sortIndex}</small>}
                {buttons}
              </footer>
            </>
          )
        }}
        page={{
          current: query.page,
          size: query.size,
          total,
          compact: items || compact,
          onChange: (page, size) => change({ ...query, page, size })
        }}
        error={error}
        retry={retry}
      />
    </section>
  )
}

function unavailable(back: () => void) {
  return (
    <EditorDrawer drawerWithoutSubmit title="记录不可用" onCancel={back}>
      <Empty description="记录已不存在或不在当前列表中" />
    </EditorDrawer>
  )
}

export function OptionsPage() {
  const navigate = useNavigate()
  const [types, setTypes] = useState<OptionType[]>([])

  const { kind, edit, openItems, back, initial, continueAdding } = useOptionPages()
  const [query, setQuery] = useState(kind ? initialQuery : initial)
  const desktop = useEditorDrawer()

  const scrollTarget = useRef<number | undefined>(undefined)
  const [reload, setReload] = useState<{ target?: number }>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const viewport = useRef<HTMLDivElement>(null)
  const filtered = filterTypes(types, query.keyword)
  const visible = filtered.slice((query.page - 1) * query.size, query.page * query.size)
  const selected = types.find((row) => String(row.id) === kind)

  function changePage(next: Query, rows = types, target?: number) {
    scrollTarget.current = target
    let matches = filterTypes(rows, next.keyword)
    if (target !== undefined) {
      // 先在筛选结果中定位，只有目标不可见时才清除用户的筛选。
      if (!matches.some((type) => type.id === target)) {
        matches = rows
        next = { ...next, keyword: '' }
      }
      const index = matches.findIndex((type) => type.id === target)
      if (index >= 0) next = { ...next, page: Math.floor(index / next.size) + 1 }
      else message.warning('目标类别已不可用，请刷新后重试')
    }
    const page = Math.min(next.page, Math.max(1, Math.ceil(matches.length / next.size)))
    setQuery({ ...next, page })
  }

  const applyRows = useEffectEvent((rows: typeof types) => changePage(query, rows, reload.target))

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setLoading(true)
    setError('')
    loadTypes(signal)
      .then((rows) => {
        if (signal.aborted) return
        setTypes(rows)
        applyRows(rows)
      })
      .catch((reason) => {
        if (signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401)
          navigate('/login', { replace: true })
        else setError(reason instanceof Error ? reason.message : '选项类别加载失败')
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [reload, navigate])

  useEffect(() => {
    if (loading) return
    const target = viewport.current?.querySelector(`[data-row-key="${scrollTarget.current}"]`)
    if (target) target.scrollIntoView({ block: 'nearest' })
    else viewport.current?.scrollTo(0, 0)
  }, [query, loading])
  const editing = edit === 'new' ? null : types.find((row) => String(row.id) === edit)
  const detail =
    loading || error ? null : kind ? (
      selected ? (
        <ItemPanel
          key={selected.id}
          type={selected}
          types={types}
          locate={(target) => {
            changePage(query, types, target)
            openItems(target, true)
          }}
        />
      ) : (
        unavailable(back)
      )
    ) : edit ? (
      editing === undefined ? (
        unavailable(back)
      ) : (
        <CatalogEditor
          resource={optionKinds}
          editing={editing}
          onCancel={back}
          onSaved={(id, body, keepAdding) => {
            if (keepAdding) continueAdding()
            else back()
            const { kindCode, names, sortIndex } = body
            if (
              !Number.isSafeInteger(id) ||
              id <= 0 ||
              typeof kindCode !== 'string' ||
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
              id,
              kindCode,
              names,
              sortIndex,
              remark: typeof body.remark === 'string' ? body.remark : null
            }
            const next = [...types.filter((t) => t.id !== id), row].sort(
              (a, b) => a.sortIndex - b.sortIndex || a.id - b.id
            )
            setTypes(next)
            const last = Math.max(
              1,
              Math.ceil(filterTypes(next, query.keyword).length / query.size)
            )
            if (query.page > last) setQuery({ ...query, page: last })
          }}
        />
      )
    ) : null
  return (
    <>
      <section className={styles.optionMain} aria-label="选项管理" hidden={!!detail && !desktop}>
        <OptionList
          query={query}
          change={changePage}
          loading={loading}
          error={error}
          retry={() => setReload({ ...reload })}
          total={filtered.length}
          viewport={viewport}
          rows={visible}
          removed={() => setReload({})}
        />
      </section>
      {detail}
    </>
  )
}

function ItemPanel({
  type,
  types,
  locate
}: {
  type: OptionType
  types: OptionType[]
  locate: (id: number) => void
}) {
  const navigate = useNavigate()
  const desktop = useEditorDrawer()
  const kindName = useKindName()
  const { edit, back, initial, continueAdding } = useOptionPages()
  const kindId = type.id
  const [{ query, background }, setRequest] = useState({ query: initial, background: false })
  const setQuery = (next: Query) => setRequest({ query: next, background: false })
  const scrollTop = useRef(0)
  const [data, setData] = useState<Page<OptionItem>>({ items: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const viewport = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const params = new URLSearchParams({
      kindId: String(kindId),
      page: String(query.page),
      size: String(query.size)
    })
    if (query.keyword) params.set('keyword', query.keyword)
    setLoading(true)
    setError('')
    api<Page<OptionItem>>(`/bzss/api${optionItems.path}?${params}`, { signal })
      .then((page) => {
        if (signal.aborted) return
        // 后端尚未升级或返回错误归属时，不允许把其他类别的项展示为当前类别。
        if (page.items.some((item) => item.kindId !== kindId))
          throw new Error('选项项目所属类别不匹配，请检查服务端筛选')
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
        else setError(reason instanceof Error ? reason.message : '选项项目加载失败')
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [kindId, query, navigate, background])

  const editing = edit === 'new' ? null : data.items.find((row) => String(row.id) === edit)
  const form =
    edit && !error ? (
      editing === undefined ? (
        loading ? null : (
          unavailable(back)
        )
      ) : (
        <CatalogEditor
          resource={optionItems}
          editing={editing}
          defaults={{ kindId }}
          typeOptions={types.map((row) => ({
            value: row.id,
            label: [
              kindName(row) + '（' + row.kindCode + '）',
              ...Object.values(row.names).filter((name) => name && name !== kindName(row))
            ].join(' · ')
          }))}
          onCancel={back}
          onSaved={(id, body, keepAdding) => {
            if (typeof body.kindId === 'number' && body.kindId !== kindId) {
              if (keepAdding) {
                continueAdding()
                setRequest({ query: { ...query }, background: true })
              } else locate(body.kindId)
              return
            }
            const { itemCode, nameCn, sortIndex } = body
            const row =
              typeof itemCode === 'string' &&
              typeof nameCn === 'string' &&
              typeof sortIndex === 'number'
                ? { ...editing, ...optionNames(body), id, kindId, itemCode, nameCn, sortIndex }
                : undefined
            const next = row && servicePageAfterSave(data, query, editing, row)
            if (next) setData(next)
            else setRequest({ query: { ...query }, background: true })
            if (keepAdding) continueAdding()
            else back()
          }}
        />
      )
    ) : null
  const hidden = !desktop && !!form
  useLayoutEffect(() => {
    const node = viewport.current
    if (!node || hidden) return
    node.scrollTop = scrollTop.current
    return () => {
      scrollTop.current = node.scrollTop
    }
  }, [hidden])
  if (hidden) return form
  return (
    <EditorDrawer
      drawerWithoutSubmit
      width="min(960px, 96vw)"
      title={kindName(type) + ' · 选项项目'}
      onCancel={back}
    >
      {form}
      <OptionList
        items
        query={query}
        change={setQuery}
        loading={loading}
        background={background}
        error={error}
        retry={() => setQuery({ ...query })}
        total={data.total}
        viewport={viewport}
        rows={data.items}
        removed={() => setQuery({ ...query })}
      />
    </EditorDrawer>
  )
}
