import { usePartners, usePartnerSearch } from '@/components/usePartners'
import { loadAll } from '@/api/loadAll'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Button,
  DatePicker,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Pagination,
  Popconfirm,
  Select,
  Space,
  Spin,
  Switch,
  Table,
  Tabs,
  Tooltip,
  message
} from 'antd'
import type { RangePickerProps } from 'antd/es/date-picker'
import 'dayjs/locale/zh-cn'
import {
  ArrowLeftOutlined,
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
type Kind = { id: number; code: string; nameCn: string }
type Currency = { code: string; name: string }
type Serv3Name = { id: number; servKindId: number; nameCn: string }
type FeeItem = { id: number; nameCn: string }
type Template = { id: number; bjCode: string; bjName: string; servKindId: number }
type Quote = {
  id: number
  statusi: number
  statuss: string
  bjCode: string
  bjName: string
  cgBjTplId: number
  supplierId: number
  servKindId: number
  settType: string
  currency: string
  quoDate: string
  begDate: string
  endDate: string
  remark?: string
}
type QuoteItem = {
  id: number
  cgBjInfoId: number
  servTypeId: number
  feeItemId: number
  isPayOn: boolean
  begQty: number
  endQty: number
  price: number
  currency: number
  unit: string
  withTax: boolean
  taxRate: number
  remark?: string
}
type InfoValues = {
  bjCode: string
  bjName: string
  supplierId?: number
  cgBjTplId?: number
  servKindId?: number
  settType: string
  currency: string
  quoDate: string
  begDate: string
  endDate: string
  statusi: number
  statuss: string
  remark?: string
}
type ItemValues = {
  servTypeId?: number
  feeItemId?: number
  isPayOn: boolean
  begQty: number
  endQty: number
  price: number
  currency: number
  unit: string
  withTax: boolean
  taxRate: number
  remark?: string
}

const infoApi = '/bzss/api/finscg/bj-infos'
const itemApi = '/bzss/api/finscg/bj-items'
const settTypes = [
  { value: 'Ticket', label: '票结' },
  { value: 'week', label: '周结' },
  { value: 'Moon', label: '月结' }
]
const emptyItem: ItemValues = {
  isPayOn: false,
  begQty: 0,
  endQty: 0,
  price: 0,
  currency: 0,
  unit: '',
  withTax: false,
  taxRate: 0,
  remark: ''
}

function fail(error: unknown, fallback: string) {
  message.error(error instanceof Error ? error.message : fallback)
}

function todayText() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function quoteNo(supplierCode?: string, kindCode?: string) {
  return `BJ_${supplierCode?.trim() || 'xxxx'}_${kindCode?.trim() || 'pppp'}_${todayText().slice(2).replaceAll('-', '')}`
}

function dateText(value?: string) {
  return value ? value.slice(0, 10) : ''
}

function dateBody(value: string) {
  return `${value}T00:00:00`
}

type Filters = {
  codes?: string
  bjName?: string
  keyword?: string
  supplierId?: number
  servKindId?: number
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
  statusi?: number
  quoDateFrom?: string
  quoDateTo?: string
  validFrom?: string
  validTo?: string
}

const maxCodes = 500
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
  const navigate = useNavigate()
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
        if (reason instanceof ApiError && reason.status === 401)
          navigate('/login', { replace: true })
        else setError(reason instanceof Error ? reason.message : '加载失败')
      })
    return () => controller.abort()
  }, [path, attempt, navigate])

  function retry() {
    setError('')
    setAttempt((current) => current + 1)
  }

  return {
    rows: rows ?? [],
    props: {
      'aria-label': label,
      placeholder: error ? `${label}加载失败` : label,
      loading: !rows && !error,
      allowClear: true,
      showSearch: searchByLabel,
      notFoundContent: error ? (
        <Button type="link" title={error} onClick={retry}>
          重新加载{label}
        </Button>
      ) : rows ? (
        '暂无匹配项'
      ) : (
        '加载中…'
      )
    }
  }
}

export function CgBjQuotePage() {
  const location = useLocation()
  return location.pathname === '/cg-bj-quotes' ? <QuoteList /> : <QuoteEditor />
}

function QuoteList() {
  const navigate = useNavigate()
  const [form] = Form.useForm<Filters>()
  const [expanded, setExpanded] = useState(false)
  const advancedCount = Form.useWatch(
    (values: Filters) =>
      [values.settType, values.currency, values.cgBjTplId, values.validDates?.some(Boolean)].filter(
        Boolean
      ).length,
    form
  )
  const [query, setQuery] = useState<QuoteQuery>({ page: 1, size: 20 })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [rows, setRows] = useState<Quote[]>([])
  const [total, setTotal] = useState(0)
  const viewport = useRef<HTMLDivElement>(null)
  const kinds = useQuoteOptions<Kind>('/bzss/api/base/serv1-kind', '产品类别')
  const suppliers = usePartners(
    'supplier',
    rows.map((row) => row.supplierId)
  )
  const searchSuppliers = usePartnerSearch('supplier', Form.useWatch('supplierId', form))
  const currencies = useQuoteOptions<Currency>('/base/api/base/currency', '结算币种')
  const templates = useQuoteOptions<Template>('/bzss/api/finscg/bj-tpl-infos', '报价模板')

  // 表单是未提交的草稿。查询和状态页签一起提交当前输入，翻页只改上次提交的分页参数。
  function submit(statusi?: number) {
    const { codes, keyword, bjName, quoteDates, validDates, ...fields } = form.getFieldsValue()
    const bjCodes = parseCodes(codes)
    if (bjCodes.length > maxCodes) {
      message.error(`报价单号去重后最多可查询 ${maxCodes} 个，当前有 ${bjCodes.length} 个`)
      return
    }
    setQuery({
      ...fields,
      page: 1,
      size: query.size,
      statusi,
      bjCodes: bjCodes.length ? bjCodes : undefined,
      keyword: keyword?.trim() || undefined,
      bjName: bjName?.trim() || undefined,
      // 按本地日历日期传值，避免转换为 UTC 后偏移一天。
      quoDateFrom: quoteDates?.[0]?.format('YYYY-MM-DD'),
      quoDateTo: quoteDates?.[1]?.format('YYYY-MM-DD'),
      validFrom: validDates?.[0]?.format('YYYY-MM-DD'),
      validTo: validDates?.[1]?.format('YYYY-MM-DD')
    })
  }

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setLoading(true)
    setError('')
    api<Page<Quote>>(`${infoApi}/search`, {
      method: 'POST',
      body: JSON.stringify(query),
      signal
    })
      .then((data) => {
        if (signal.aborted) return
        if (!Array.isArray(data?.items) || !Number.isSafeInteger(data.total) || data.total < 0) {
          throw new Error('采购报价列表格式不正确')
        }
        const last = Math.max(1, Math.ceil(data.total / query.size))
        if (query.page > last) {
          setQuery({ ...query, page: last })
          return
        }
        setRows(data.items)
        setTotal(data.total)
        viewport.current?.scrollTo(0, 0)
      })
      .catch((reason) => {
        if (signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401) {
          navigate('/login', { replace: true })
          return
        }
        setRows([])
        setTotal(0)
        setError(reason instanceof Error ? reason.message : '加载采购报价失败')
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [navigate, query])

  const kindName = (id: number) => kinds.rows.find((item) => item.id === id)?.nameCn ?? String(id)
  const supplierName = (id: number) => {
    const supplier = suppliers.find((item) => item.id === id)
    return supplier ? `${supplier.code}-${supplier.nameCn}` : String(id)
  }
  const settName = (value: string) => settTypes.find((item) => item.value === value)?.label ?? value

  async function remove(row: Quote) {
    try {
      await api(`${infoApi}/${row.id}`, { method: 'DELETE' })
      message.success('删除成功')
      setQuery((current) => ({ ...current }))
    } catch (error) {
      fail(error, '删除失败')
    }
  }

  return (
    <section className={`${styles.page} ${search.list}`} aria-label="采购报价管理">
      <DataListLayout
        loading={loading}
        interactionBlocked={loading}
        tableViewportRef={viewport}
        filters={
          <Form form={form} className={search.filters} onFinish={() => submit(query.statusi)}>
            <Form.Item className={search.codes} name="codes">
              <Input.TextArea
                aria-label="报价单号"
                allowClear
                placeholder="请输入报价单号，多个单号用逗号、空格或换行分隔"
                count={{ max: maxCodes, strategy: (value) => parseCodes(value).length, show: true }}
                classNames={{ count: search.count, textarea: search.textarea }}
              />
            </Form.Item>
            <Form.Item name="bjName">
              <Input aria-label="报价名称" placeholder="报价名称" allowClear />
            </Form.Item>
            <Form.Item name="supplierId">
              <Select {...searchSuppliers.props} allowClear />
            </Form.Item>
            <div className={search.range} role="group" aria-label="报价日期">
              {/* 只手动填写一端后直接离开输入框，也要保留已经输入的有效日期。 */}
              <Form.Item name="quoteDates" trigger="onCalendarChange">
                <DatePicker.RangePicker {...rangeProps} prefix="报价日期" />
              </Form.Item>
            </div>
            <Form.Item name="keyword">
              <Input aria-label="综合关键字" placeholder="综合关键字" allowClear />
            </Form.Item>
            <Form.Item name="servKindId">
              <Select
                {...kinds.props}
                options={kinds.rows.map((item) => ({ value: item.id, label: item.nameCn }))}
              />
            </Form.Item>
            <div className={search.actions}>
              <Button
                onClick={() => {
                  form.resetFields()
                  setQuery({ page: 1, size: query.size })
                }}
              >
                重置
              </Button>
              <Button type="primary" htmlType="submit">
                查询
              </Button>
              <Button type="link" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                {expanded ? '收起' : advancedCount ? `展开 (${advancedCount})` : '展开'}
                {expanded ? <UpOutlined /> : <DownOutlined />}
              </Button>
            </div>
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
                  label: item.name ? `${item.code} - ${item.name}` : item.code
                }))}
              />
            </Form.Item>
            <Form.Item name="cgBjTplId" className={search.template} hidden={!expanded}>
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
          </Form>
        }
        toolbar={
          <div className={search.toolbar}>
            <Tabs
              aria-label="报价状态"
              activeKey={String(query.statusi ?? 'all')}
              items={statusTabs}
              onTabClick={(key) => submit(key === 'all' ? undefined : Number(key))}
            />
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => navigate('/cg-bj-quotes/new')}
            >
              新增
            </Button>
          </div>
        }
        table={
          <Table<Quote>
            className={common.resultTable}
            rowKey="id"
            size="middle"
            dataSource={rows}
            pagination={false}
            scroll={{ x: 1200 }}
            locale={{
              emptyText: error ? (
                <Empty description={error}>
                  <Button onClick={() => setQuery({ ...query })}>重新加载</Button>
                </Empty>
              ) : (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无采购报价" />
              )
            }}
            columns={[
              { title: '报价单号', dataIndex: 'bjCode', width: 220 },
              { title: '报价名称', dataIndex: 'bjName', ellipsis: true },
              {
                title: '供应商',
                dataIndex: 'supplierId',
                width: 180,
                ellipsis: true,
                render: supplierName
              },
              { title: '产品类别', dataIndex: 'servKindId', width: 120, render: kindName },
              { title: '结算类型', dataIndex: 'settType', width: 90, render: settName },
              { title: '结算币种', dataIndex: 'currency', width: 90 },
              { title: '报价日期', dataIndex: 'quoDate', width: 110, render: dateText },
              { title: '状态', dataIndex: 'statuss', width: 90 },
              { title: '备注', dataIndex: 'remark', ellipsis: true },
              {
                title: '操作',
                width: 112,
                align: 'center',
                fixed: 'right',
                render: (_, row) => (
                  <Space size={4}>
                    <Tooltip title="编辑">
                      <Button
                        type="text"
                        size="small"
                        className={common.editButton}
                        icon={<EditOutlined />}
                        aria-label="编辑"
                        onClick={() => navigate(`/cg-bj-quotes/${row.id}`)}
                      />
                    </Tooltip>
                    <Popconfirm title="确认删除？" onConfirm={() => remove(row)}>
                      <Tooltip title="删除" placement="left">
                        <Button
                          type="text"
                          size="small"
                          danger
                          className={common.deleteButton}
                          icon={<DeleteOutlined />}
                          aria-label="删除"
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
              showTotal={(count) => `总共 ${count} 条`}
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
              <span>正在加载中</span>
            </div>
          ) : null
        }
      />
    </section>
  )
}

function QuoteEditor() {
  const navigate = useNavigate()
  const location = useLocation()
  const idText = location.pathname.split('/')[2]
  const id = idText && idText !== 'new' ? Number(idText) : null
  const [form] = Form.useForm<InfoValues>()
  const [itemForm] = Form.useForm<ItemValues>()
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [kinds, setKinds] = useState<Kind[]>([])
  const partners = usePartnerSearch('supplier', Form.useWatch('supplierId', form))
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [templates, setTemplates] = useState<Template[]>([])
  const [types, setTypes] = useState<Serv3Name[]>([])
  const [fees, setFees] = useState<FeeItem[]>([])
  const [items, setItems] = useState<QuoteItem[]>([])
  const [itemEditing, setItemEditing] = useState<QuoteItem | null>()
  const servKindId = Form.useWatch('servKindId', form)
  const statusi = Form.useWatch('statusi', form)

  const loadItems = useCallback(async (quoteId: number) => {
    setItems(await loadAll<QuoteItem>(itemApi, { cgBjInfoId: String(quoteId) }))
  }, [])

  useEffect(() => {
    let cancelled = false
    void Promise.all([
      loadAll<Kind>('/bzss/api/base/serv1-kind'),
      loadAll<Currency>('/base/api/base/currency'),
      loadAll<Template>('/bzss/api/finscg/bj-tpl-infos'),
      loadAll<Serv3Name>('/bzss/api/base/serv3-name'),
      loadAll<FeeItem>('/bzss/api/base/fee-item')
    ])
      .then(([kindRows, currencyRows, templateRows, typeRows, feeRows]) => {
        if (cancelled) return
        setKinds(kindRows)
        setCurrencies(currencyRows)
        setTemplates(templateRows)
        setTypes(typeRows)
        setFees(feeRows)
      })
      .catch((error: unknown) => fail(error, '基础资料加载失败'))
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!id) {
      const today = todayText()
      const code = quoteNo()
      form.setFieldsValue({
        bjCode: code,
        bjName: code,
        settType: 'Ticket',
        currency: 'CNY',
        quoDate: today,
        begDate: today,
        endDate: today,
        statusi: 1,
        statuss: '草稿',
        remark: ''
      })
      return
    }
    let cancelled = false
    setLoading(true)
    void api<Quote>(`${infoApi}/${id}`)
      .then((row) => {
        if (cancelled) return
        form.setFieldsValue({
          ...row,
          quoDate: dateText(row.quoDate),
          begDate: dateText(row.begDate),
          endDate: dateText(row.endDate)
        })
        return loadItems(id)
      })
      .catch((error: unknown) => fail(error, '加载采购报价单失败'))
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [form, id, loadItems])

  function refreshCode(supplierId?: number, servKindId?: number) {
    if (id) return
    const supplier = supplierId ? partners.items.get(supplierId) : undefined
    const kind = kinds.find((item) => item.id === servKindId)
    const next = quoteNo(supplier?.code, kind?.code)
    const currentCode = form.getFieldValue('bjCode') as string
    const currentName = form.getFieldValue('bjName') as string
    form.setFieldsValue({
      bjCode: currentCode?.includes('xxxx') || currentCode?.includes('pppp') ? next : currentCode,
      bjName: currentName?.includes('xxxx') || currentName?.includes('pppp') ? next : currentName
    })
  }

  function bodyFrom(values: InfoValues, nextStatus?: { statusi: number; statuss: string }) {
    return {
      ...values,
      statusi: nextStatus?.statusi ?? values.statusi,
      statuss: nextStatus?.statuss ?? values.statuss,
      quoDate: dateBody(values.quoDate),
      begDate: dateBody(values.begDate),
      endDate: dateBody(values.endDate),
      remark: values.remark?.trim() || null
    }
  }

  async function saveInfo(values: InfoValues) {
    if (!values.supplierId || !values.cgBjTplId || !values.servKindId) {
      message.error('请完整填写供应商、报价模版和产品类别')
      return
    }
    setSaving(true)
    try {
      const body = bodyFrom(values)
      if (id) {
        await api(`${infoApi}/${id}`, { method: 'PUT', body: JSON.stringify(body) })
        message.success('更新成功')
      } else {
        const created = await api<number>(infoApi, { method: 'POST', body: JSON.stringify(body) })
        message.success('添加成功')
        navigate(`/cg-bj-quotes/${created}`, { replace: true })
      }
    } catch (error) {
      fail(error, '保存失败')
    } finally {
      setSaving(false)
    }
  }

  async function submitReview() {
    const values = await form.validateFields()
    setSaving(true)
    try {
      await api(`${infoApi}/${id}`, {
        method: 'PUT',
        body: JSON.stringify(bodyFrom(values, { statusi: 2, statuss: '待审核' }))
      })
      form.setFieldsValue({ statusi: 2, statuss: '待审核' })
      message.success('提交成功')
    } catch (error) {
      fail(error, '提交审核失败')
    } finally {
      setSaving(false)
    }
  }

  async function saveItem(values: ItemValues) {
    if (!id || !values.servTypeId || !values.feeItemId) return
    const body = { ...values, cgBjInfoId: id, remark: values.remark?.trim() || null }
    try {
      if (itemEditing) {
        await api(`${itemApi}/${itemEditing.id}`, { method: 'PUT', body: JSON.stringify(body) })
      } else {
        await api(itemApi, { method: 'POST', body: JSON.stringify(body) })
      }
      setItemEditing(undefined)
      message.success('保存成功')
      await loadItems(id)
    } catch (error) {
      fail(error, '保存明细失败')
    }
  }

  async function removeItem(row: QuoteItem) {
    if (!id) return
    try {
      await api(`${itemApi}/${row.id}`, { method: 'DELETE' })
      message.success('删除成功')
      await loadItems(id)
    } catch (error) {
      fail(error, '删除明细失败')
    }
  }

  const typeOptions = types.filter((item) => !servKindId || item.servKindId === servKindId)

  return (
    <section className={styles.editor} aria-label={id ? '编辑采购报价单' : '新增采购报价单'}>
      <div className={styles.toolbar}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/cg-bj-quotes')}>
          返回列表
        </Button>
        <h1>{id ? '编辑采购报价单' : '新增采购报价单'}</h1>
        {id && statusi === 1 ? (
          <Button
            type="primary"
            style={{ justifySelf: 'end' }}
            loading={saving}
            onClick={() => void submitReview()}
          >
            提交审核
          </Button>
        ) : (
          <span />
        )}
      </div>
      <Spin spinning={loading}>
        <div className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>报价单基本信息</h2>
            <Button
              type="link"
              icon={collapsed ? <DownOutlined /> : <UpOutlined />}
              onClick={() => setCollapsed((value) => !value)}
            >
              {collapsed ? '展开' : '收起'}
            </Button>
          </div>
          {!collapsed && (
            <Form<InfoValues>
              form={form}
              layout="horizontal"
              labelCol={{ flex: '96px' }}
              colon={false}
              requiredMark
              onFinish={(values) => void saveInfo(values)}
            >
              <div className={styles.grid}>
                <Form.Item
                  label="报价单号"
                  name="bjCode"
                  rules={[{ required: true, message: '请输入报价单号' }]}
                >
                  <Input placeholder="请输入报价单编号" />
                </Form.Item>
                <Form.Item
                  label="报价名称"
                  name="bjName"
                  rules={[{ required: true, message: '请输入报价名称' }]}
                >
                  <Input placeholder="请输入报价单名称" />
                </Form.Item>
                <Form.Item
                  label="供应商名称"
                  name="supplierId"
                  rules={[{ required: true, message: '请选择供应商' }]}
                >
                  <Select
                    {...partners.props}
                    placeholder="请选择供应商"
                    onChange={(value) => refreshCode(value, form.getFieldValue('servKindId'))}
                  />
                </Form.Item>
                <Form.Item
                  label="结算类型"
                  name="settType"
                  rules={[{ required: true, message: '请选择结算类型' }]}
                >
                  <Select placeholder="请选择结算类型" options={settTypes} />
                </Form.Item>
                <Form.Item
                  label="报价模版"
                  name="cgBjTplId"
                  rules={[{ required: true, message: '请选择报价模版' }]}
                >
                  <Select
                    placeholder="请选择报价模版"
                    showSearch
                    optionFilterProp="label"
                    options={templates.map((item) => ({
                      value: item.id,
                      label: item.bjName || item.bjCode
                    }))}
                    onChange={(value) => {
                      const template = templates.find((item) => item.id === value)
                      if (!template) return
                      form.setFieldValue('servKindId', template.servKindId)
                      refreshCode(form.getFieldValue('supplierId'), template.servKindId)
                    }}
                  />
                </Form.Item>
                <Form.Item
                  label="产品类别"
                  name="servKindId"
                  rules={[{ required: true, message: '请选择产品类别' }]}
                >
                  <Select
                    placeholder="请选择产品类别"
                    showSearch
                    optionFilterProp="label"
                    options={kinds.map((item) => ({ value: item.id, label: item.nameCn }))}
                    onChange={(value) => refreshCode(form.getFieldValue('supplierId'), value)}
                  />
                </Form.Item>
                <Form.Item
                  label="结算币种"
                  name="currency"
                  rules={[{ required: true, message: '请选择结算币种' }]}
                >
                  <Select
                    placeholder="请选择结算币种"
                    options={currencies.map((item) => ({ value: item.code, label: item.code }))}
                  />
                </Form.Item>
                <Form.Item label="状态" name="statuss">
                  <Input disabled />
                </Form.Item>
                <Form.Item name="statusi" hidden>
                  <Input />
                </Form.Item>
                <Form.Item
                  label="报价日期"
                  name="quoDate"
                  rules={[{ required: true, message: '请选择报价日期' }]}
                >
                  <Input type="date" />
                </Form.Item>
                <Form.Item
                  label="开始日期"
                  name="begDate"
                  rules={[{ required: true, message: '请选择开始日期' }]}
                >
                  <Input type="date" />
                </Form.Item>
                <Form.Item
                  label="结束日期"
                  name="endDate"
                  rules={[{ required: true, message: '请选择结束日期' }]}
                >
                  <Input type="date" />
                </Form.Item>
                <Form.Item className={styles.wide} label="备注" name="remark">
                  <Input.TextArea rows={3} placeholder="请输入备注" />
                </Form.Item>
              </div>
              <div className={styles.actions}>
                <Button type="primary" htmlType="submit" loading={saving}>
                  保存报价单
                </Button>
              </div>
            </Form>
          )}
        </div>
      </Spin>
      {id && (
        <div className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>报价明细</h2>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                itemForm.setFieldsValue(emptyItem)
                setItemEditing(null)
              }}
            >
              新增
            </Button>
          </div>
          <Table<QuoteItem>
            rowKey="id"
            size="middle"
            dataSource={items}
            pagination={false}
            scroll={{ x: 1100 }}
            locale={{
              emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无报价明细" />
            }}
            columns={[
              {
                title: '服务类型',
                dataIndex: 'servTypeId',
                render: (value: number) => types.find((item) => item.id === value)?.nameCn ?? value
              },
              {
                title: '费用项目',
                dataIndex: 'feeItemId',
                render: (value: number) => fees.find((item) => item.id === value)?.nameCn ?? value
              },
              {
                title: '代缴',
                dataIndex: 'isPayOn',
                width: 70,
                render: (value: boolean) => (value ? '是' : '否')
              },
              { title: '数量从', dataIndex: 'begQty', width: 90 },
              { title: '数量至', dataIndex: 'endQty', width: 90 },
              { title: '单价', dataIndex: 'price', width: 100 },
              { title: '币种', dataIndex: 'currency', width: 100 },
              { title: '单位', dataIndex: 'unit', width: 80 },
              {
                title: '含税',
                dataIndex: 'withTax',
                width: 70,
                render: (value: boolean) => (value ? '是' : '否')
              },
              { title: '税率', dataIndex: 'taxRate', width: 80 },
              { title: '备注', dataIndex: 'remark', ellipsis: true },
              {
                title: '操作',
                width: 100,
                align: 'center',
                fixed: 'right',
                render: (_, row) => (
                  <Space size={4}>
                    <Button
                      type="text"
                      size="small"
                      icon={<EditOutlined />}
                      aria-label="编辑明细"
                      onClick={() => {
                        itemForm.setFieldsValue(row)
                        setItemEditing(row)
                      }}
                    />
                    <Popconfirm title="确认删除这条明细？" onConfirm={() => removeItem(row)}>
                      <Button
                        type="text"
                        size="small"
                        danger
                        icon={<DeleteOutlined />}
                        aria-label="删除明细"
                      />
                    </Popconfirm>
                  </Space>
                )
              }
            ]}
          />
        </div>
      )}
      <Modal
        title={itemEditing ? '编辑报价明细' : '新增报价明细'}
        open={itemEditing !== undefined}
        width={720}
        centered
        okButtonProps={{ htmlType: 'submit', form: 'cg-bj-quote-item-form' }}
        onCancel={() => setItemEditing(undefined)}
        destroyOnHidden
      >
        <Form<ItemValues>
          id="cg-bj-quote-item-form"
          form={itemForm}
          layout="horizontal"
          labelCol={{ flex: '96px' }}
          colon={false}
          onFinish={(values) => void saveItem(values)}
        >
          <div className={styles.grid}>
            <Form.Item
              label="服务类型"
              name="servTypeId"
              rules={[{ required: true, message: '请选择服务类型' }]}
            >
              <Select
                placeholder="请选择服务类型"
                options={typeOptions.map((item) => ({ value: item.id, label: item.nameCn }))}
                showSearch
                optionFilterProp="label"
              />
            </Form.Item>
            <Form.Item
              label="费用项目"
              name="feeItemId"
              rules={[{ required: true, message: '请选择费用项目' }]}
            >
              <Select
                placeholder="请选择费用项目"
                options={fees.map((item) => ({ value: item.id, label: item.nameCn }))}
                showSearch
                optionFilterProp="label"
              />
            </Form.Item>
            <Form.Item label="代缴" name="isPayOn" valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item label="单位" name="unit" rules={[{ required: true, message: '请输入单位' }]}>
              <Input />
            </Form.Item>
            <Form.Item label="数量从" name="begQty">
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="数量至" name="endQty">
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="单价" name="price">
              <InputNumber style={{ width: '100%' }} precision={3} />
            </Form.Item>
            <Form.Item label="币种" name="currency">
              <InputNumber style={{ width: '100%' }} precision={3} />
            </Form.Item>
            <Form.Item label="税率" name="taxRate">
              <InputNumber style={{ width: '100%' }} precision={3} />
            </Form.Item>
            <Form.Item label="含税" name="withTax" valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item className={styles.wide} label="备注" name="remark">
              <Input.TextArea rows={2} />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </section>
  )
}
