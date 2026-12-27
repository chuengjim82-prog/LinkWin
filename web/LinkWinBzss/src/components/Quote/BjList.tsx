import { useFunctionAccess } from '@shared/useFunctionAccess'
import { useAutoSearch } from '@shared/hooks/useAutoSearch'
import { readPageSize, writePageSize } from '@shared/hooks/useListPreferences'
import useLanguage from '@shared/i18n/useLanguage'
import useEditorDrawer from '@shared/components/useEditorDrawer'
import useMediaQuery from '@shared/components/useMediaQuery'
import { ListActions } from '@shared/components/DataList'
import type { Serv2Type } from './BjServiceFields'
import { usePartners, usePartnerSearch } from '@/components/usePartners'
import { loadAll } from '@/api/loadAll'
import { type ComponentType, useCallback, useEffectEvent, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button, DatePicker, Form, Input, Select, Tabs, Tooltip, message } from 'antd'
import type { RangePickerProps } from 'antd/es/date-picker'
import 'dayjs/locale/zh-cn'
import {
  SearchOutlined,
  QuestionCircleOutlined,
  ReloadOutlined,
  DownOutlined,
  PlusOutlined,
  UpOutlined
} from '@ant-design/icons'
import { ApiError, api } from '@/api'
import { uniqueRowIds } from '@/api/cgBj'
import BjResults, { type ListRecord, type QuoteLayout } from './BjResults'
import useQuoteText from '@/i18n/useQuoteText'
import type { InfoTableProps } from './InfoTable'
import { currencyOption, useSettlementOptions, templateLabel } from './quoteOptions'
import SaveGuard from './SaveGuard'
import useInlineEdit from './useInlineEdit'
import search from './CgBjQuotePage.module.css'

type Page<T> = { items: T[]; total: number }
type Kind = { id: number; code: string; displayName: string }
type Currency = { code: string; displayName: string }
type Template = { id: number; bjName: string; bjCode: string }
type TemplateOption = Template & {
  servNameId?: number | null
  servKindId: number
  servTypeId: number
}
function fail(error: unknown, fallback: string) {
  message.error(error instanceof Error ? error.message : fallback)
}

type Filters = {
  codes?: string
  bjName?: string
  keyword?: string
  creatorNic?: string
  remark?: string
  customerId?: number
  xsBjTplId?: number
  supplierId?: number
  servKindId?: number
  servTypeId?: number
  settType?: string
  currency?: string
  cgBjTplId?: number
  quoteDates?: RangePickerProps['value']
  validDates?: RangePickerProps['value']
}

type QuoteQuery = Omit<Filters, 'codes' | 'quoteDates' | 'validDates'> & {
  page: number
  size: number
  bjCodes?: string[]
  isActived?: boolean
  createdFrom?: string
  createdTo?: string
  statusi?: number
  quoDateFrom?: string
  quoDateTo?: string
  validFrom?: string
  validTo?: string
}

const maxCodes = 500

function affectsSearch(query: QuoteQuery, before: ListRecord, row: ListRecord) {
  return (
    ((query.bjCodes?.length || query.keyword) && before.bjCode !== row.bjCode) ||
    ((query.bjName || query.keyword) && before.bjName !== row.bjName) ||
    ((query.remark || query.keyword) && before.remark !== row.remark) ||
    (query.servKindId && before.servKindId !== row.servKindId) ||
    (query.servTypeId && before.servTypeId !== row.servTypeId) ||
    (query.isActived != null && before.isActived !== row.isActived) ||
    ((query.statusi != null || query.keyword) && before.statusi !== row.statusi) ||
    (query.supplierId && before.supplierId !== row.supplierId) ||
    (query.cgBjTplId && before.cgBjTplId !== row.cgBjTplId) ||
    ((query.settType || query.keyword) && before.settType !== row.settType) ||
    ((query.currency || query.keyword) && before.currency !== row.currency) ||
    ((query.quoDateFrom || query.quoDateTo) && before.quoDate !== row.quoDate) ||
    ((query.validFrom || query.validTo) &&
      (before.begDate !== row.begDate || before.endDate !== row.endDate))
  )
}

async function readPage<Row extends ListRecord>(
  infoApi: string,
  query: QuoteQuery,
  title: string,
  signal?: AbortSignal
) {
  const data = await api<Page<Row>>(`${infoApi}/search`, {
    method: 'POST',
    body: JSON.stringify(query),
    signal
  })
  if (
    !Array.isArray(data?.items) ||
    !uniqueRowIds(data.items) ||
    !Number.isSafeInteger(data.total) ||
    data.total < data.items.length
  ) {
    throw new Error(title + '列表格式不正确')
  }
  return { ...data, last: Math.max(1, Math.ceil(data.total / query.size)) }
}

const searchByLabel = { optionFilterProp: 'label' }
const rangeProps: RangePickerProps = {
  format: 'YYYY-MM-DD',
  allowEmpty: [true, true],
  // 回车只确认日期，避免填写起止日期时触发表单的默认提交。
  onKeyDown: (event) => {
    if (event.key === 'Enter') event.preventDefault()
  },
  classNames: { popup: { root: search.datePopup } }
}

function parseCodes(value = '') {
  return [...new Set(value.split(/[\s,，]+/).filter(Boolean))]
}

// 各下拉框独立加载，某一类资料请求失败时仍可使用其他条件。
function useQuoteOptions<T>(path: string | undefined, label: string) {
  const { ui } = useLanguage()
  const text = useQuoteText()
  const loadFailed = useEffectEvent(() => ui('Message.LoadFailed'))
  const navigate = useNavigate()
  const login = useEffectEvent(() => void navigate('/login', { replace: true }))
  const [rows, setRows] = useState<T[]>()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    const { signal } = controller
    loadAll<T>(path, undefined, signal)
      .then((items) => {
        if (!signal.aborted) setRows(items)
      })
      .catch((reason) => {
        if (signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401) login()
        else setError(reason instanceof Error ? reason.message : loadFailed())
      })
    return () => controller.abort()
  }, [path, attempt])

  function retry() {
    setError('')
    setAttempt((current) => current + 1)
  }

  return {
    rows: rows ?? [],
    error,
    retry,
    props: {
      'aria-label': label,
      placeholder: error ? `${label} · ${ui('Message.LoadFailed')}` : label,
      loading: !rows && !error,
      allowClear: true,
      showSearch: searchByLabel,
      notFoundContent: error ? (
        <Button type="link" title={error} onClick={retry}>
          {ui('Button.Reload')}
          {label}
        </Button>
      ) : rows ? (
        text('NoMatch')
      ) : (
        text('Loading')
      )
    }
  }
}

function PartnerField({ purchase }: { purchase: boolean }) {
  const field = purchase ? 'supplierId' : 'customerId'
  const partner = usePartnerSearch(
    purchase ? 'supplier' : 'customer',
    Form.useWatch((values: Filters) => values[field])
  )
  return (
    <Form.Item name={field}>
      <Select {...partner.props} allowClear />
    </Form.Item>
  )
}

function AdvancedQuoteFields({
  purchase,
  expanded,
  currencies,
  templates
}: {
  purchase: boolean
  expanded: boolean
  currencies: ReturnType<typeof useQuoteOptions<Currency>>
  templates: ReturnType<typeof useQuoteOptions<TemplateOption>>
}) {
  const text = useQuoteText()
  const settTypes = useSettlementOptions()
  return (
    <>
      <Form.Item name="settType" hidden={!expanded}>
        <Select
          aria-label={text('Settlement')}
          placeholder={text('Settlement')}
          allowClear
          showSearch={searchByLabel}
          options={settTypes}
        />
      </Form.Item>
      <Form.Item name="currency" hidden={!expanded}>
        <Select {...currencies.props} options={currencies.rows.map(currencyOption)} />
      </Form.Item>
      <Form.Item
        name={purchase ? 'cgBjTplId' : 'xsBjTplId'}
        className={search.template}
        hidden={!expanded}
      >
        <Select
          {...templates.props}
          options={templates.rows.map((item) => ({
            value: item.id,
            label: templateLabel(item)
          }))}
        />
      </Form.Item>
      <div className={search.range} role="group" aria-label={text('Validity')} hidden={!expanded}>
        <Form.Item name="validDates" trigger="onCalendarChange">
          <DatePicker.RangePicker
            {...rangeProps}
            separator={text('Range')}
            prefix={text('Validity')}
          />
        </Form.Item>
      </div>
    </>
  )
}

type ListProps<Row extends ListRecord> = {
  layout: QuoteLayout
  inline?: {
    Table: ComponentType<InfoTableProps<Row>>
    save: (row: Row, original: Row) => Promise<Row>
  }
  purchase: boolean
  template: boolean
  infoApi: string
  path: string
}

type DetailChange<Row> = { source: 'read'; row: Row } | { source: 'save'; row: Template }

export default function BjList<Row extends ListRecord>({
  editor: Editor,
  ...props
}: ListProps<Row> & {
  editor: ComponentType<{ onSaved: (row: Template) => void; onLoaded: (row: Row) => void }>
}) {
  const { pathname } = useLocation()
  const active = pathname === props.path
  const desktop = useEditorDrawer()
  const showList = active || (desktop && pathname === props.path + '/new')
  // 直接打开单据时不预加载列表，访问过列表后保留筛选、分页和表格滚动位置。
  const [visited, setVisited] = useState(showList)
  if (showList && !visited) setVisited(true)
  const [change, setChange] = useState<DetailChange<Row>>()
  const onLoaded = useCallback((row: Row) => setChange({ source: 'read', row }), [])
  return (
    <>
      {visited && <QuoteList {...props} active={showList} change={change} />}
      {!active && (
        <Editor
          key={pathname.slice(props.path.length + 1).split('/')[0]}
          onLoaded={onLoaded}
          onSaved={(row) => setChange({ source: 'save', row })}
        />
      )}
    </>
  )
}
function QuoteList<Row extends ListRecord>({
  layout,
  inline: editing,
  purchase,
  template,
  infoApi,
  path,
  active,
  change
}: ListProps<Row> & { active: boolean; change: DetailChange<Row> | undefined }) {
  const desktop = useEditorDrawer()
  const inline = !!editing
  const { pathname } = useLocation()
  const InlineTable = editing?.Table
  const can = useFunctionAccess()
  const { ui, base } = useLanguage()
  const narrow = useMediaQuery('(max-width: 420px)')
  const iconActions = narrow && base !== 'zh'
  const title = (purchase ? '采购' : '销售') + (template ? '报价模板' : '报价')
  const text = useQuoteText()
  const pageTitle = template
    ? text(purchase ? 'PurchaseTemplates' : 'SalesTemplates')
    : text(purchase ? 'PurchaseQuotes' : 'SalesQuotes')
  const codeLabel = text(template ? 'TemplateCode' : 'QuoteCode')
  const nameLabel = text(template ? 'TemplateName' : 'QuoteName')
  const dateLabel = text(template ? 'Created' : 'QuoteDate')
  const partnerField = purchase ? 'supplierId' : 'customerId'

  const navigate = useNavigate()
  const login = useEffectEvent(() => void navigate('/login', { replace: true }))
  const [form] = Form.useForm<Filters>()
  const [expanded, setExpanded] = useState(false)
  const hiddenCounts = Form.useWatch(
    (values: Filters) => ({
      mobile: [values.codes?.trim(), values.quoteDates?.some(Boolean), values.servKindId].filter(
        Boolean
      ).length,
      advanced: [
        values.servTypeId,
        values.settType,
        values.currency,
        values.cgBjTplId,
        values.xsBjTplId,
        values.remark,
        values.validDates?.some(Boolean)
      ].filter(Boolean).length
    }),
    form
  )
  const advancedCount = (hiddenCounts?.advanced ?? 0) + (desktop ? 0 : (hiddenCounts?.mobile ?? 0))
  const [query, setQuery] = useState<QuoteQuery>(() => ({ page: 1, size: readPageSize(path) }))
  const [request, setRequest] = useState<'search' | 'sync'>()
  const loading = request === 'search'
  const [error, setError] = useState('')
  const [rows, setRows] = useState<Row[]>([])
  const [total, setTotal] = useState(0)
  const viewport = useRef<HTMLDivElement>(null)
  const products = useQuoteOptions<Serv2Type & { isBuy: boolean; isSale: boolean }>(
    '/bzss/api/base/serv3-name',
    text('Product')
  )
  const types = useQuoteOptions<Serv2Type>('/bzss/api/base/serv2-type', text('Type'))
  const kindId = Form.useWatch('servKindId', form)
  const kinds = useQuoteOptions<Kind>('/bzss/api/base/serv1-kind', text('Kind'))
  const currencies = useQuoteOptions<Currency>(
    template ? undefined : '/base/api/basc/currency',
    text('Currency')
  )
  const templates = useQuoteOptions<TemplateOption>(
    template
      ? undefined
      : purchase
        ? '/bzss/api/finscg/bj-tpl-info'
        : '/bzss/api/finsxs/bj-tpl-info',
    text('Template')
  )
  const partners = usePartners(
    purchase ? 'supplier' : 'customer',
    template ? [] : rows.map((row) => row[partnerField] ?? 0)
  )
  // 刚在筛选栏输入就进表格时，旧计时器不能代替用户提交正在输入的单元格。
  const auto = useAutoSearch(() => {
    if (active || !inline) form.submit()
  })
  const editor = useInlineEdit<Row>(async (row, original) => {
    if (!editing) throw new Error('当前列表不支持行内编辑')
    const updated = await editing.save(row, original)
    setRows((current) => current.map((r) => (r.id === row.id ? { ...r, ...updated } : r)))
    if (!affectsSearch(query, original, updated)) return { updated }
    // 当前行可能已被筛掉，先核对当前页再决定能否把焦点移到同一行的下一格。
    try {
      const data = await readPage<Row>(infoApi, query, title)
      if (query.page > data.last) {
        setQuery({ ...query, page: data.last })
        return { updated, refreshed: [] }
      }
      setRows(data.items)
      setTotal(data.total)
      return { updated, refreshed: data.items }
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401)
        void navigate('/login', { replace: true })
      else message.warning('修改已保存，列表同步失败，请重新查询')
      // PUT 已成功，回读失败不能重发，也不能再用旧记录触发下一次写入。
      return { updated, refreshed: [] }
    }
  }, auto.cancel)
  // 表单是未提交的草稿。查询和状态页签一起提交当前输入，翻页只改上次提交的分页参数。
  function submit(statusi?: number) {
    auto.cancel()
    const { codes, keyword, bjName, quoteDates, validDates, ...fields } = form.getFieldsValue()
    const bjCodes = parseCodes(codes)
    if (bjCodes.length > maxCodes) {
      if (!desktop) setExpanded(true)
      message.error(text('CodeLimit', { name: codeLabel, max: maxCodes, count: bjCodes.length }))
      return
    }
    editor.run(() =>
      setQuery({
        ...fields,
        page: 1,
        size: query.size,
        statusi: template ? undefined : statusi,
        isActived: template && statusi !== undefined ? statusi === 1 : undefined,
        bjCodes: bjCodes.length ? bjCodes : undefined,
        keyword: keyword?.trim() || undefined,
        bjName: bjName?.trim() || undefined,
        // 按本地日历日期传值，避免转换为 UTC 后偏移一天。
        [template ? 'createdFrom' : 'quoDateFrom']: quoteDates?.[0]?.format('YYYY-MM-DD'),
        [template ? 'createdTo' : 'quoDateTo']: quoteDates?.[1]?.format('YYYY-MM-DD'),
        validFrom: validDates?.[0]?.format('YYYY-MM-DD'),
        validTo: validDates?.[1]?.format('YYYY-MM-DD')
      })
    )
  }

  const lastQuery = useRef<QuoteQuery | null>(null)
  const pageRequest = useRef<{ controller: AbortController; details: Map<number, Row> } | null>(
    null
  )
  useEffect(
    () => () => {
      pageRequest.current?.controller.abort()
      // 直接从详情首次返回时，重新挂载不能接续已经取消的列表请求。
      pageRequest.current = null
      lastQuery.current = null
    },
    []
  )
  const patchInfo = useEffectEvent((event: DetailChange<Row>) => {
    const previous = rows.find((row) => row.id === event.row.id)
    if (!previous) return event.source === 'read'
    // 详情可能读到更晚的状态、供应商等。即使用户没打开抽屉，下一次整行 PUT 也必须用新值。
    if (event.source === 'read') {
      const fresh = event.row
      setRows((current) => current.map((row) => (row.id === fresh.id ? fresh : row)))
      return !affectsSearch(query, previous, fresh)
    }
    const filtered = Object.entries(query).some(
      ([key, value]) => key !== 'page' && key !== 'size' && value != null && value !== ''
    )
    if (inline || !filtered)
      setRows((current) =>
        current.map((row) => (row.id === event.row.id ? { ...row, ...event.row } : row))
      )
    return !filtered
  })
  useEffect(() => {
    const background = lastQuery.current === query && !!change
    lastQuery.current = query
    // 新增成功后，详情 GET 与列表同步可以并行。后到的列表不能覆盖先读到的详情。
    if (background && change.source === 'read' && pageRequest.current) {
      pageRequest.current.details.set(change.row.id, change.row)
      return
    }
    pageRequest.current?.controller.abort()
    pageRequest.current = null
    const local = background && patchInfo(change)
    setRequest(local ? undefined : background ? 'sync' : 'search')
    if (local) return
    const controller = new AbortController()
    const { signal } = controller
    const details = new Map<number, Row>()
    pageRequest.current = { controller, details }
    setError('')
    readPage<Row>(infoApi, query, title, signal)
      .then((data) => {
        if (signal.aborted) return
        if (query.page > data.last) {
          setQuery({ ...query, page: data.last })
          return
        }
        const items = details.size
          ? data.items.map((row) => details.get(row.id) ?? row)
          : data.items
        setRows(items)
        setTotal(data.total)
        if (
          details.size &&
          data.items.some((row, index) => affectsSearch(query, row, items[index]))
        )
          setQuery({ ...query })
        if (!background) viewport.current?.scrollTo(0, 0)
      })
      .catch((reason) => {
        if (signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401) {
          login()
          return
        }
        if (background) {
          if (details.size) setRows((rows) => rows.map((row) => details.get(row.id) ?? row))
          fail(reason, '列表同步失败，请重新查询')
          return
        }
        setRows([])
        setTotal(0)
        setError(reason instanceof Error ? reason.message : '加载' + title + '失败')
      })
      .finally(() => {
        if (signal.aborted) return
        pageRequest.current = null
        setRequest(undefined)
      })
  }, [query, infoApi, title, change])

  const partnerName = (id: number) => {
    const partner = partners.find((item) => item.id === id)
    return partner ? `${partner.code}-${partner.nameCn}` : String(id)
  }
  async function deleteRecord(id: number) {
    try {
      await api(`${infoApi}/${id}`, { method: 'DELETE' })
      message.success(ui('Message.Deleted'))
      setQuery((current) => ({ ...current }))
    } catch (error) {
      fail(error, ui('Message.DeleteFailed'))
    }
  }

  function remove(id: number) {
    return inline ? editor.deleteRow(id, () => deleteRecord(id)) : deleteRecord(id)
  }

  const status = template
    ? query.isActived == null
      ? undefined
      : Number(query.isActived)
    : query.statusi
  function changePage(next: number, size: number) {
    if (size !== query.size) writePageSize(path, size)
    editor.run(() => setQuery({ ...query, size, page: size === query.size ? next : 1 }))
  }
  const textSearch = {
    ...auto.composition,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      auto.schedule(event.target.value)
  }
  const filters = (
    <Form
      name="quote-search"
      form={form}
      className={search.filters}
      data-expanded={expanded}
      onValuesChange={(changed: Partial<Filters>) => {
        if ('quoteDates' in changed || 'validDates' in changed) {
          const dates = changed.quoteDates ?? changed.validDates
          if (dates && (!dates[0] || !dates[1])) {
            auto.cancel()
            return
          }
        } else if (
          ['codes', 'keyword', 'bjName', 'remark', 'creatorNic'].some((key) => key in changed)
        )
          return
        auto.schedule('')
      }}
      onFinish={() => submit(status)}
    >
      <Form.Item className={search.codes} name="codes">
        <Input.TextArea
          {...textSearch}
          aria-label={codeLabel}
          allowClear
          placeholder={text('CodeHint', { name: codeLabel })}
          count={{ max: maxCodes, strategy: (value) => parseCodes(value).length, show: true }}
          classNames={{ count: search.count, textarea: search.textarea }}
        />
      </Form.Item>
      <Form.Item name="bjName">
        <Input {...textSearch} aria-label={nameLabel} placeholder={nameLabel} allowClear />
      </Form.Item>
      {template ? (
        <Form.Item name="creatorNic">
          <Input
            {...textSearch}
            aria-label={text('Creator')}
            placeholder={text('Creator')}
            allowClear
          />
        </Form.Item>
      ) : (
        <PartnerField purchase={purchase} />
      )}
      <div className={search.range} role="group" aria-label={dateLabel}>
        {/* 只手动填写一端后直接离开输入框，也要保留已经输入的有效日期。 */}
        <Form.Item name="quoteDates" trigger="onCalendarChange">
          <DatePicker.RangePicker {...rangeProps} separator={text('Range')} prefix={dateLabel} />
        </Form.Item>
      </div>
      <Form.Item name="servKindId" className={search.kind}>
        <Select
          {...kinds.props}
          onChange={() => form.setFieldValue('servTypeId', undefined)}
          options={kinds.rows.map((item) => ({ value: item.id, label: item.displayName }))}
        />
      </Form.Item>
      <div className={search.keywordRow}>
        <Form.Item className={search.keyword} name="keyword">
          <Input
            {...textSearch}
            aria-keyshortcuts="/"
            aria-label={ui('Form.KeywordAll')}
            placeholder={ui(iconActions ? 'Button.KeywordPlaceholder' : 'Form.KeywordAll')}
            allowClear
          />
        </Form.Item>
        <div className={search.actions} data-compact={iconActions}>
          <Button
            type="primary"
            data-action="query"
            htmlType="submit"
            aria-label={ui('Button.Search')}
            title={ui('Button.Search')}
            icon={iconActions ? <SearchOutlined aria-hidden /> : undefined}
          >
            {!iconActions && ui('Button.Search')}
          </Button>
          <Button
            aria-label={ui('Button.Reset')}
            title={ui('Button.Reset')}
            icon={iconActions ? <ReloadOutlined aria-hidden /> : undefined}
            onClick={() => {
              auto.cancel()
              editor.run(() => {
                form.resetFields()
                setQuery({ page: 1, size: query.size })
              })
            }}
          >
            {!iconActions && ui('Button.Reset')}
          </Button>
          {can('create') && (
            <>
              <span aria-hidden="true" className={search.divider} />
              <Button
                type="primary"
                data-action="create"

                htmlType="button"
                aria-label={ui('Button.Create')}
                title={ui('Button.Create')}
                icon={<PlusOutlined aria-hidden />}
                onClick={() => void navigate(path + '/new', { state: { quoteParent: path } })}
              >
                {!iconActions && ui('Button.Create')}
              </Button>
            </>
          )}
          <Button type="link" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            {ui(expanded ? 'Button.FoldSection' : 'Button.ShowSection')}
            {!expanded && advancedCount ? ' (' + advancedCount + ')' : ''}
            {expanded ? <UpOutlined aria-hidden /> : <DownOutlined aria-hidden />}
          </Button>
        </div>
      </div>
      <Form.Item name="servTypeId" hidden={!expanded}>
        <Select
          {...types.props}
          options={types.rows
            .filter((t) => !kindId || t.servKindId === kindId)
            .map((t) => ({ value: t.id, label: t.displayName }))}
        />
      </Form.Item>
      {template ? (
        <Form.Item name="remark" hidden={!expanded}>
          <Input
            {...textSearch}
            aria-label={text('Remark')}
            placeholder={text('Remark')}
            allowClear
          />
        </Form.Item>
      ) : (
        <AdvancedQuoteFields
          purchase={purchase}
          expanded={expanded}
          currencies={currencies}
          templates={templates}
        />
      )}
    </Form>
  )
  const canEdit = can('edit') && can('update')
  const openDetail = (id: number) => void navigate(path + '/' + id)
  const toolbar = (
    <div className={search.toolbar}>
      <Tabs
        aria-label={text(template ? 'TemplateStatus' : 'QuoteStatus')}
        tabBarExtraContent={
          inline &&
          canEdit &&
          desktop && (
            <Tooltip
              trigger={['hover', 'focus', 'click']}
              title={
                <div className={search.shortcuts}>
                  <span>{ui('Table.InlineEdit')}</span>
                  <span>
                    <kbd>Tab</kbd>
                    {ui('Table.MoveCell')}
                  </span>
                  <span>
                    <kbd>Esc</kbd>
                    {ui('Table.CancelEdit')}
                  </span>
                </div>
              }
            >
              <Button
                size="small"
                type="text"
                icon={<QuestionCircleOutlined aria-hidden />}
                aria-label={ui('Table.InlineEdit')}
              >
                <span className={search.hint}>{ui('Table.InlineEdit')}</span>
              </Button>
            </Tooltip>
          )
        }
        activeKey={String(status ?? 'all')}
        items={[
          { key: 'all', label: text('All') },
          { key: '1', label: text(template ? 'Enabled' : 'Draft') },
          { key: template ? '0' : '2', label: text(template ? 'Disabled' : 'Pending') }
        ]}
        onTabClick={(key) => submit(key === 'all' ? undefined : Number(key))}
      />
    </div>
  )
  return (
    <section
      style={active ? undefined : { display: 'none' }}
      className={search.list}
      aria-label={pageTitle}
    >
      {inline && pathname === path && <SaveGuard editor={editor} />}
      {InlineTable && desktop && canEdit ? (
        <InlineTable
          partnerName={partnerName}
          templates={templates}
          currencies={currencies}
          rows={rows}
          editor={editor}
          kinds={kinds}
          types={types}
          products={products}
          filters={filters}
          toolbar={toolbar}
          viewport={viewport}
          page={{
            current: query.page,
            size: query.size,
            total,
            onChange: changePage
          }}
          loading={loading}
          syncing={request === 'sync'}
          error={error}
          retry={() => setQuery({ ...query })}
          details={openDetail}
          remove={remove}
        />
      ) : (
        <BjResults<Row>
          layout={layout}
          resourceKey={path}
          purchase={purchase}
          template={template}
          title={title}
          types={types.rows}
          kinds={kinds.rows}
          products={products.rows}
          partnerName={partnerName}
          dataSource={rows}
          filters={filters}
          toolbar={toolbar}
          loading={loading}
          interactionBlocked={loading || !!error || editor.deletingId != null}
          tableViewportRef={viewport}
          error={error}
          retry={() => setQuery({ ...query })}
          actionWidth={canEdit ? 112 : 152}
          actions={(row, mobile) => (
            <ListActions
              labels={mobile}
              edit={() => openDetail(row.id)}
              beforeEdit={
                !canEdit &&
                can('query') && (
                  <Button size="small" type="link" onClick={() => openDetail(row.id)}>
                    {text('Details')}
                  </Button>
                )
              }
              confirm={{ onConfirm: () => remove(row.id) }}
            />
          )}
          page={{ current: query.page, size: query.size, total, onChange: changePage }}
        />
      )}
    </section>
  )
}
