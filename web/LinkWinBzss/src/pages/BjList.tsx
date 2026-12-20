import { useAutoSearch } from '@shared/hooks/useAutoSearch'
import useLanguage from '@shared/i18n/useLanguage'
import useEditorDrawer from '@shared/components/useEditorDrawer'
import type { Serv2Type } from './BjServiceFields'
import { usePartners, usePartnerSearch } from '@/components/usePartners'
import { loadAll } from '@/api/loadAll'
import { type ComponentType, useEffectEvent, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Button,
  DatePicker,
  Empty,
  Form,
  Input,
  Pagination,
  Popconfirm,
  Select,
  Space,
  Spin,
  Table,
  Tabs,
  Tooltip,
  message
} from 'antd'
import type { RangePickerProps } from 'antd/es/date-picker'
import 'dayjs/locale/zh-cn'
import {
  DeleteOutlined,
  DownOutlined,
  EditOutlined,
  PlusOutlined,
  UpOutlined
} from '@ant-design/icons'
import { ApiError, api } from '@/api'
import DataListLayout from '@/components/DataListLayout'
import common from './ResourcePage.module.css'
import styles from './BjTemplatePage.module.css'
import search from './CgBjQuotePage.module.css'

type Page<T> = { items: T[]; total: number }
type Kind = { id: number; code: string; displayName: string }
type Currency = { code: string; displayName: string }
type Template = { id: number; bjName: string; bjCode: string }
type Row = Template & { supplierId: number; customerId: number }
const settTypes = [
  { value: 'Ticket', label: '票结' },
  { value: 'week', label: '周结' },
  { value: 'Moon', label: '月结' }
]
function fail(error: unknown, fallback: string) {
  message.error(error instanceof Error ? error.message : fallback)
}

function dateText(value?: string) {
  return value ? value.slice(0, 10) : ''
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
const templateTabs = [
  { key: 'all', label: '全部' },
  { key: '1', label: '启用' },
  { key: '0', label: '停用' }
]
const statusTabs = [
  { key: 'all', label: '全部' },
  { key: '1', label: '草稿' },
  { key: '2', label: '待审核' }
]
const searchByLabel = { optionFilterProp: 'label' }
const rangeProps: RangePickerProps = {
  format: 'YYYY-MM-DD',
  separator: '至',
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
function useQuoteOptions<T>(path: string, label: string) {
  const { ui } = useLanguage()
  const loadFailed = useEffectEvent(() => ui('Message.LoadFailed'))
  const navigate = useNavigate()
  const login = useEffectEvent(() => navigate('/login', { replace: true }))
  const [rows, setRows] = useState<T[]>()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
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
        '暂无匹配项'
      ) : (
        '加载中…'
      )
    }
  }
}

function PartnerField({ purchase }: { purchase: boolean }) {
  const field = purchase ? 'supplierId' : 'customerId'
  const partner = usePartnerSearch(purchase ? 'supplier' : 'customer', Form.useWatch(field))
  return (
    <Form.Item name={field}>
      <Select {...partner.props} allowClear />
    </Form.Item>
  )
}

function AdvancedQuoteFields({ purchase, expanded }: { purchase: boolean; expanded: boolean }) {
  const currencies = useQuoteOptions<Currency>('/base/api/base/currency', '结算币种')
  const templates = useQuoteOptions<Template>(
    purchase ? '/bzss/api/finscg/bj-tpl-infos' : '/bzss/api/finsxs/bj-tpl-infos',
    '报价模板'
  )
  return (
    <>
      <Form.Item name="settType" hidden={!expanded}>
        <Select
          aria-label="结算类型"
          placeholder="结算类型"
          allowClear
          showSearch={searchByLabel}
          options={settTypes}
        />
      </Form.Item>
      <Form.Item name="currency" hidden={!expanded}>
        <Select
          {...currencies.props}
          options={currencies.rows.map((item) => ({
            value: item.code,
            label: item.displayName ? `${item.code} - ${item.displayName}` : item.code
          }))}
        />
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
            label: item.bjName ? `${item.bjCode} - ${item.bjName}` : item.bjCode
          }))}
        />
      </Form.Item>
      <div className={search.range} role="group" aria-label="有效期" hidden={!expanded}>
        <Form.Item name="validDates" trigger="onCalendarChange">
          <DatePicker.RangePicker {...rangeProps} prefix="有效期" />
        </Form.Item>
      </div>
    </>
  )
}

type ListProps = {
  purchase: boolean
  template: boolean
  infoApi: string
  path: string
}

export default function BjList({
  editor: Editor,
  ...props
}: ListProps & { editor: ComponentType<{ onSaved: (row: Template) => void }> }) {
  const { pathname } = useLocation()
  const active = pathname === props.path
  const desktop = useEditorDrawer()
  const showList = active || (desktop && pathname === props.path + '/new')
  // 直接打开单据时不预加载列表，访问过列表后保留筛选、分页和表格滚动位置。
  const [visited, setVisited] = useState(showList)
  if (showList && !visited) setVisited(true)
  const [saved, setSaved] = useState<Template>()
  return (
    <>
      {visited && <QuoteList {...props} active={showList} saved={saved} />}
      {!active && <Editor key={pathname.split('/')[2]} onSaved={setSaved} />}
    </>
  )
}
function QuoteList({
  purchase,
  template,
  infoApi,
  path,
  active,
  saved
}: ListProps & { active: boolean; saved: Template | undefined }) {
  const { ui } = useLanguage()
  const title = (purchase ? '采购' : '销售') + (template ? '报价模板' : '报价')
  const codeLabel = template ? '模板单号' : '报价单号'
  const nameLabel = template ? '模板名称' : '报价名称'
  const dateLabel = template ? '创建日期' : '报价日期'
  const partnerField = purchase ? 'supplierId' : 'customerId'

  const navigate = useNavigate()
  const login = useEffectEvent(() => navigate('/login', { replace: true }))
  const [form] = Form.useForm<Filters>()
  const [expanded, setExpanded] = useState(false)
  const advancedCount = Form.useWatch(
    (values: Filters) =>
      [
        values.servTypeId,
        values.settType,
        values.currency,
        values.cgBjTplId,
        values.xsBjTplId,
        values.remark,
        values.validDates?.some(Boolean)
      ].filter(Boolean).length,
    form
  )
  const [query, setQuery] = useState<QuoteQuery>({ page: 1, size: 20 })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [rows, setRows] = useState<Row[]>([])
  const [total, setTotal] = useState(0)
  const viewport = useRef<HTMLDivElement>(null)
  const types = useQuoteOptions<Serv2Type>('/bzss/api/base/serv2-type', '业务子类')
  const kindId = Form.useWatch('servKindId', form)
  const kinds = useQuoteOptions<Kind>('/bzss/api/base/serv1-kind', '业务类型')
  const partners = usePartners(
    purchase ? 'supplier' : 'customer',
    template ? [] : rows.map((row) => row[partnerField])
  )
  // 表单是未提交的草稿。查询和状态页签一起提交当前输入，翻页只改上次提交的分页参数。
  function submit(statusi?: number) {
    auto.cancel()
    const { codes, keyword, bjName, quoteDates, validDates, ...fields } = form.getFieldsValue()
    const bjCodes = parseCodes(codes)
    if (bjCodes.length > maxCodes) {
      message.error(`${codeLabel}去重后最多可查询 ${maxCodes} 个，当前有 ${bjCodes.length} 个`)
      return
    }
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
  }

  const lastQuery = useRef<QuoteQuery | null>(null)
  const patchInfo = useEffectEvent((record: Template) => {
    if (!rows.some((row) => row.id === record.id)) return false
    setRows((current) => current.map((row) => (row.id === record.id ? { ...row, ...record } : row)))
    return true
  })
  useEffect(() => {
    const background = lastQuery.current === query && !!saved
    lastQuery.current = query
    if (background && saved) {
      const filtered = Object.entries(query).some(
        ([key, value]) => key !== 'page' && key !== 'size' && value != null && value !== ''
      )
      if (!filtered && patchInfo(saved)) return
    }
    const controller = new AbortController()
    const { signal } = controller
    setLoading(!background)
    setError('')
    api<Page<Row>>(`${infoApi}/search`, {
      method: 'POST',
      body: JSON.stringify(query),
      signal
    })
      .then((data) => {
        if (signal.aborted) return
        if (!Array.isArray(data?.items) || !Number.isSafeInteger(data.total) || data.total < 0) {
          throw new Error(title + '列表格式不正确')
        }
        const last = Math.max(1, Math.ceil(data.total / query.size))
        if (query.page > last) {
          setQuery({ ...query, page: last })
          return
        }
        setRows(data.items)
        setTotal(data.total)
        if (!background) viewport.current?.scrollTo(0, 0)
      })
      .catch((reason) => {
        if (signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401) {
          login()
          return
        }
        if (background) {
          fail(reason, '保存成功，列表同步失败')
          return
        }
        setRows([])
        setTotal(0)
        setError(reason instanceof Error ? reason.message : '加载' + title + '失败')
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [query, infoApi, title, saved])

  const kindName = (id: number) =>
    kinds.rows.find((item) => item.id === id)?.displayName ?? String(id)
  const partnerName = (id: number) => {
    const partner = partners.find((item) => item.id === id)
    return partner ? `${partner.code}-${partner.nameCn}` : String(id)
  }
  const settName = (value: string) => settTypes.find((item) => item.value === value)?.label ?? value

  async function remove(row: Row) {
    try {
      await api(`${infoApi}/${row.id}`, { method: 'DELETE' })
      message.success(ui('Message.Deleted'))
      setQuery((current) => ({ ...current }))
    } catch (error) {
      fail(error, ui('Message.DeleteFailed'))
    }
  }

  const status = template
    ? query.isActived == null
      ? undefined
      : Number(query.isActived)
    : query.statusi
  const auto = useAutoSearch(() => form.submit())
  const textSearch = {
    ...auto.composition,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      auto.schedule(event.target.value)
  }
  return (
    <section
      style={active ? undefined : { display: 'none' }}
      className={`${styles.page} ${search.list}`}
      aria-label={template ? title : title + '管理'}
    >
      <DataListLayout
        loading={loading}
        interactionBlocked={loading}
        tableViewportRef={viewport}
        filters={
          <Form
            name="quote-search"
            form={form}
            className={search.filters}
            onFinish={() => submit(status)}
          >
            <Form.Item className={search.codes} name="codes">
              <Input.TextArea
                {...textSearch}
                aria-label={codeLabel}
                allowClear
                placeholder={'请输入' + codeLabel + '，多个单号用逗号、空格或换行分隔'}
                count={{ max: maxCodes, strategy: (value) => parseCodes(value).length, show: true }}
                classNames={{ count: search.count, textarea: search.textarea }}
              />
            </Form.Item>
            <Form.Item name="bjName">
              <Input {...textSearch} aria-label={nameLabel} placeholder={nameLabel} allowClear />
            </Form.Item>
            {template ? (
              <Form.Item name="creatorNic">
                <Input {...textSearch} aria-label="创建人" placeholder="创建人" allowClear />
              </Form.Item>
            ) : (
              <PartnerField purchase={purchase} />
            )}
            <div className={search.range} role="group" aria-label={dateLabel}>
              {/* 只手动填写一端后直接离开输入框，也要保留已经输入的有效日期。 */}
              <Form.Item name="quoteDates" trigger="onCalendarChange">
                <DatePicker.RangePicker {...rangeProps} prefix={dateLabel} />
              </Form.Item>
            </div>
            <Form.Item name="servKindId">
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
                  aria-label={ui('Form.KeywordAll')}
                  placeholder={ui('Form.KeywordAll')}
                  allowClear
                />
              </Form.Item>
              <div className={search.actions}>
                <Button type="primary" data-action="query" htmlType="submit">
                  {ui('Button.Search')}
                </Button>
                <Button
                  onClick={() => {
                    auto.cancel()
                    form.resetFields()
                    setQuery({ page: 1, size: query.size })
                  }}
                >
                  {ui('Button.Reset')}
                </Button>
                <span aria-hidden="true" className={search.divider} />
                <Button
                  type="primary"
                  data-action="create"
                  htmlType="button"
                  icon={<PlusOutlined />}
                  onClick={() => navigate(path + '/new', { state: { quoteParent: path } })}
                >
                  {ui('Button.Create')}
                </Button>
                <Button type="link" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                  {expanded ? '收起' : advancedCount ? `展开 (${advancedCount})` : '展开'}
                  {expanded ? <UpOutlined /> : <DownOutlined />}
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
                <Input {...textSearch} aria-label="备注" placeholder="备注" allowClear />
              </Form.Item>
            ) : (
              <AdvancedQuoteFields purchase={purchase} expanded={expanded} />
            )}
          </Form>
        }
        toolbar={
          <div className={search.toolbar}>
            <Tabs
              aria-label={template ? '模板状态' : '报价状态'}
              activeKey={String(status ?? 'all')}
              items={template ? templateTabs : statusTabs}
              onTabClick={(key) => submit(key === 'all' ? undefined : Number(key))}
            />
          </div>
        }
        table={
          <Table<Row>
            className={common.resultTable}
            rowKey="id"
            size="middle"
            dataSource={rows}
            pagination={false}
            scroll={{ x: template ? 1010 : 1330 }}
            locale={{
              emptyText: error ? (
                <Empty description={error}>
                  <Button onClick={() => setQuery({ ...query })}>{ui('Button.Reload')}</Button>
                </Empty>
              ) : (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={'暂无' + title} />
              )
            }}
            columns={[
              { title: codeLabel, dataIndex: 'bjCode', width: 220 },
              { title: nameLabel, dataIndex: 'bjName', ellipsis: true },
              ...(template
                ? []
                : [
                    {
                      title: purchase ? '供应商' : '客户',
                      dataIndex: partnerField,
                      width: 180,
                      ellipsis: true,
                      render: partnerName
                    }
                  ]),
              { title: '业务类型', dataIndex: 'servKindId', width: 120, render: kindName },
              {
                title: '业务子类',
                dataIndex: 'servTypeId',
                width: 130,
                render: (id: number) =>
                  types.rows.find((t) => t.id === id)?.displayName || id || '—'
              },
              ...(template
                ? [
                    {
                      title: ui('Button.Enable'),
                      dataIndex: 'isActived',
                      width: 80,
                      render: (v: boolean) => (v ? ui('Form.Yes') : ui('Form.No'))
                    }
                  ]
                : [
                    { title: '结算类型', dataIndex: 'settType', width: 90, render: settName },
                    { title: '结算币种', dataIndex: 'currency', width: 90 },
                    { title: '报价日期', dataIndex: 'quoDate', width: 110, render: dateText },
                    { title: ui('Form.Status'), dataIndex: 'statuss', width: 90 }
                  ]),
              { title: '备注', dataIndex: 'remark', ellipsis: true },
              {
                title: ui('Button.Actions'),
                width: 112,
                align: 'center',
                fixed: 'right',
                render: (_, row) => (
                  <Space size={4}>
                    <Tooltip title={ui('Button.Edit')}>
                      <Button
                        type="text"
                        size="small"
                        className={common.editButton}
                        icon={<EditOutlined />}
                        aria-label={ui('Button.Edit')}
                        onClick={() => navigate(path + '/' + row.id)}
                      />
                    </Tooltip>
                    <Popconfirm title={ui('Button.ConfirmDelete')} onConfirm={() => remove(row)}>
                      <Tooltip title={ui('Button.Delete')} placement="left">
                        <Button
                          type="text"
                          size="small"
                          danger
                          className={common.deleteButton}
                          icon={<DeleteOutlined />}
                          aria-label={ui('Button.Delete')}
                        />
                      </Tooltip>
                    </Popconfirm>
                  </Space>
                )
              }
            ]}
          />
        }
        pagination={
          total > 0 ? (
            <Pagination
              size="small"
              current={query.page}
              pageSize={query.size}
              total={total}
              showSizeChanger
              disabled={loading}
              showTotal={(count) => ui('Table.Records', { count })}
              onChange={(next, size) => {
                setQuery({ ...query, size, page: size === query.size ? next : 1 })
              }}
            />
          ) : null
        }
        loadingOverlay={
          loading ? (
            <div className={common.loadingMask} role="status">
              <Spin size="large" />
              <span>{ui('Message.Loading')}</span>
            </div>
          ) : null
        }
      />
    </section>
  )
}
