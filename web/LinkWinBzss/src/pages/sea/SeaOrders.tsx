import { useAutoSearch } from '@shared/hooks/useAutoSearch'
import BackButton from '@shared/components/BackButton'
import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useState, useMemo, useRef } from 'react'
import OrderEditor from './OrderEditor'
import type { Tab } from './editor'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  Alert,
  Button,
  Checkbox,
  DatePicker,
  Form,
  Input,
  Popover,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
  message
} from 'antd'
import {
  DownloadOutlined,
  EditOutlined,
  EyeOutlined,
  PlusOutlined,
  SettingOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { api } from '@/api'
import {
  format,
  labels,
  statusTabs,
  parentStatus,
  displayStatus,
  statusDef,
  option,
  post,
  root,
  type Result,
  type Detail,
  type Options,
  type Row
} from './model'
import Command, { type Edit } from './Command'
import DetailDrawer from './DetailDrawer'
import styles from './Sea.module.css'

const empty: Options = {
  statuses: [],
  customers: [],
  types: [],
  suppliers: [],
  custAgents: [],
  carriers: [],
  consignees: [],
  ports: [],
  fees: [],
  products: [],
  canApprove: false
}
const orderKeys =
  'OrderNo CustomerName ServTypeName ServName WaybillNo InvoiceNo Vessel VoyageNo ETA Progress SignedCount PendingReturnCount ReturnedPortCount ClosedCount OrderStatus OrderStage ConsigneeName CustomsPortId ArrivedAt DocumentCount DeadlineAt OrderDate'.split(
    ' '
  )
const boxKeys =
  'ContainerNo SizeType WaybillNo OrderNo CustomerName ContainerStatus UpdateTime SupplierId PickupDriver PickupPlate DeliveryDriver DeliveryPlate DeliveryAddress LastReturnDay SignedTime ReturnedTime CloseReason'.split(
    ' '
  )
function csv(value: string) {
  return '"' + (/^[=+@\-\t\r]/.test(value) ? "'" : '') + value.replaceAll('"', '""') + '"'
}
function getColumns(kind: string) {
  try {
    return JSON.parse(localStorage.getItem('sea.' + kind) || 'null') as string[] | null
  } catch {
    return null
  }
}
export default function SeaOrders({ creating }: { creating: boolean }) {
  const navigate = useNavigate()
  const location = useLocation()
  const state: unknown = location.state
  const route = state && typeof state === 'object' ? state : {}
  const line = 'line' in route && typeof route.line === 'number' ? route.line : undefined
  const fromDetail = 'fromDetail' in route && route.fromDetail === true
  const selectedTab = 'tab' in route ? route.tab : undefined
  const initial =
    selectedTab === 'bill' ||
    selectedTab === 'invoice' ||
    selectedTab === 'box' ||
    selectedTab === 'goods'
      ? selectedTab
      : 'create'
  const editId = Number(new URLSearchParams(location.search).get('edit'))
  const editing = !creating && editId > 0
  const navRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const nav = navRef.current
    if (!nav) return
    const observer = new ResizeObserver(() => {
      const [primary, secondary] = nav.children
      nav.toggleAttribute(
        'data-inline',
        primary.getBoundingClientRect().top === secondary.getBoundingClientRect().top
      )
    })
    observer.observe(nav)
    return () => observer.disconnect()
  }, [])
  const [form] = Form.useForm()
  const auto = useAutoSearch(() => form.submit())
  const [o, setOptions] = useState(empty)
  const [optionsAttempt, retryOptions] = useState(0)
  const [optionsIssue, setOptionsIssue] = useState<'request' | 'missing' | 'empty'>()
  const [retrying, setRetrying] = useState(false)
  const [status, setStatus] = useState<number>()
  const [scope, setScope] = useState('all')
  const [code, setCode] = useState<number>()
  const [filters, setFilters] = useState<{
    servTypeId?: number
    servNameId?: number
    start?: string
    end?: string
  }>({})
  const { ui, langCode, base, t } = useLanguage()
  const tabs = statusTabs(o, filters)
  const tr = (code: string, zh: string, en: string, ar: string) =>
    t('Order.Sea', code, base === 'ar' ? ar : base === 'en' ? en : zh)
  const all = tr('All', '全部', 'All', 'الكل')
  const columnLabels: Record<string, string> = {
    ...labels,
    OrderStatus: tr('OrderStatus', '管理状态', 'Order status', 'حالة الطلب'),
    OrderStage: tr('OrderStage', '业务阶段', 'Order stage', 'مرحلة الطلب'),
    ContainerStatus: tr('ContainerStatus', '货柜状态', 'Container status', 'حالة الحاوية'),
    PendingReturnCount: tr('PendingReturnCount', '待还柜', 'Pending returns', 'بانتظار الإعادة'),
    SignedCount: tr('SignedCount', '已签收', 'Signed for', 'تم الاستلام')
  }
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(20)
  const [result, setResult] = useState<Result>()
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [visited, setVisited] = useState(!editing)
  if (!editing && !visited) setVisited(true)
  const [revision, refresh] = useState(0)
  const [d, setDetail] = useState<Detail>()
  const [edit, setEdit] = useState<Edit>()
  const [focus, setFocus] = useState<number>()
  const [columns, setColumns] = useState(() => ({
    order: getColumns('order') || orderKeys,
    box: getColumns('box') || boxKeys
  }))
  const [now, setNow] = useState(() => Date.now())
  const byBox = scope === 'container'
  const kind = byBox ? 'box' : 'order'
  const keys = byBox ? boxKeys : orderKeys
  const first =
    scope === 'order'
      ? [
          'OrderNo',
          'WaybillNo',
          'CustomerName',
          'ConsigneeName',
          'CustomsPortId',
          'ArrivedAt',
          'DocumentCount',
          'DeadlineAt',
          'OrderStage'
        ]
      : []
  const visible = [...first, ...keys.filter((k) => !first.includes(k))].filter((k) =>
    columns[kind].includes(k)
  )
  if (!byBox) visible.unshift('OrderId')
  useEffect(() => {
    let live = true
    api<Options>(root + '/options', { cache: 'no-store' })
      .then((value) => {
        if (!live) return
        const supplied = Array.isArray(value.statuses)
        const options = supplied ? value : { ...value, statuses: [] }
        const available = statusTabs(options, {})
        setOptions(options)
        setOptionsIssue(
          !supplied
            ? 'missing'
            : available.some((s) => s.StatusLevel === 1) &&
                available.some((s) => s.StatusLevel === 2)
              ? undefined
              : 'empty'
        )
      })
      .catch((e: unknown) => {
        if (!live) return
        setOptionsIssue('request')
        message.error(e instanceof Error ? e.message : String(e))
      })
      .finally(() => {
        if (live) setRetrying(false)
      })
    return () => {
      live = false
    }
  }, [langCode, optionsAttempt])
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])
  const query = useMemo(
    () => ({ ...filters, status, scope, code, page, size }),
    [filters, status, scope, code, page, size]
  )
  const lastQuery = useRef<typeof query | null>(null)
  useEffect(() => {
    if (!visited) return
    let live = true
    // 订单操作会改变状态计数，保留列表并同步当前页及统计。
    const background = lastQuery.current === query && revision > 0
    lastQuery.current = query
    setLoading(!background)
    post<Result>('search', query)
      .then((r) => {
        if (!live) return
        const last = Math.max(1, Math.ceil(r.total / query.size))
        if (query.page > last) {
          setPage(last)
          return
        }
        setResult(r)
      })
      .catch((e: unknown) => {
        if (live) {
          if (!background) setResult(undefined)
          message.error(e instanceof Error ? e.message : String(e))
        }
      })
      .finally(() => {
        if (live) setLoading(false)
      })
    return () => {
      live = false
    }
  }, [visited, query, revision, langCode])
  async function detail(id: number, cid?: number) {
    try {
      const data = await api<Detail>(root + '/' + id)
      setFocus(cid)
      setDetail(data)
    } catch (e) {
      message.error((e as Error).message)
    }
  }
  async function download() {
    setExporting(true)
    try {
      const lines = [visible.map((k) => csv(columnLabels[k])).join(',')]
      for (let p = 1; ; p++) {
        const r = await post<Result>('search', {
          ...filters,
          status,
          scope,
          code,
          page: p,
          size: 500
        })
        lines.push(...r.items.map((row) => visible.map((k) => csv(format(row, k, o))).join(',')))
        if (p * 500 >= r.total || !r.items.length) break
      }
      const url = URL.createObjectURL(
        new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
      )
      const a = document.createElement('a')
      a.href = url
      a.download = byBox ? '海运货柜.csv' : '海运订单.csv'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 20000)
    } catch (e) {
      message.error((e as Error).message)
    } finally {
      setExporting(false)
    }
  }
  function choose(next: string, n?: number) {
    if (byBox !== (next === 'container')) {
      setResult((previous) => previous && { ...previous, items: [], total: 0 })
    }
    setScope(next)
    setCode(n)
    setPage(1)
  }
  function count(rows?: Row[], n?: number) {
    return rows?.reduce((sum, r) => sum + (n == null || r.Code === n ? Number(r.Qty) : 0), 0) || 0
  }
  function tab(group: string, name: string, total: number, n?: number) {
    const first = group === 'primary'
    const selected = first ? status === n : scope === group && code === n
    return (
      <button
        type="button"
        key={group + n}
        aria-pressed={selected}
        onClick={() => {
          if (first) {
            setStatus(n)
            choose('all')
          } else choose(group, n)
        }}
      >
        <span>
          {name}
          {total > 0 && <b>{total}</b>}
        </span>
      </button>
    )
  }
  function cell(r: Row, k: string) {
    const v = format(r, k, o)
    if (k === 'OrderNo' || k === 'ContainerNo')
      return (
        <a onClick={() => detail(Number(r.OrderId), Number(r.ContainerId) || undefined)}>{v}</a>
      )
    if (['OrderStatus', 'ContainerStatus', 'OrderStage'].includes(k) && v !== '—')
      return (
        <Tag color={statusDef(o, k, Number(displayStatus(r, k)), r.ServTypeId)?.DisColor}>{v}</Tag>
      )
    if (k === 'DeadlineAt' && r.OrderStage === 20 && r[k]) {
      const mins = Math.ceil((dayjs(String(r[k])).valueOf() - now) / 60000)
      return (
        <Tag color={mins <= 0 ? 'red' : 'orange'}>
          {mins <= 0 ? '已超期' : '剩余'} {Math.floor(Math.abs(mins) / 60)}h {Math.abs(mins) % 60}m
        </Tag>
      )
    }
    if (k === 'LastReturnDay' && r.ContainerStatus === 80 && r[k])
      return (
        <Tag color={dayjs(String(r[k])).endOf('day').valueOf() < now ? 'red' : 'orange'}>{v}</Tag>
      )
    if (k === 'ReturnedPortCount' && r[k]) return <Tag color="red">{v}</Tag>
    return v
  }
  const back = () => navigate('/sea-orders', { replace: true })
  const [loadError, setLoadError] = useState('')
  // 直接进入编辑页时只加载表单数据，返回列表时不打开详情抽屉。
  const [editorData, setEditorData] = useState<Detail>()
  const source = fromDetail ? d : editorData
  const current = editing && source?.header.Id === editId ? source : undefined
  const hasDetail = fromDetail && d?.header.Id === editId
  useEffect(() => {
    if (!editing || hasDetail) return
    let active = true
    api<Detail>(root + '/' + editId)
      .then((data) => {
        if (!active) return
        if (fromDetail) setDetail(data)
        else setEditorData(data)
      })
      .catch((e: unknown) => {
        if (active) setLoadError(e instanceof Error ? e.message : String(e))
      })
    return () => {
      active = false
      setEditorData(undefined)
    }
  }, [editing, fromDetail, hasDetail, editId])
  function openEditor(id: number, tab: Tab = 'create', line?: number) {
    setLoadError('')
    navigate('/sea-orders?edit=' + id, {
      replace: creating,
      state: { tab, line, fromDetail: !creating && !!d }
    })
  }
  const allowed =
    !current ||
    [10, 40].includes(Number(current.header.Statusi)) ||
    (current.header.Statusi === 30 && current.header.Status1 === 0)
  return (
    <>
      {(creating || editing) &&
        (creating || (current && allowed) ? (
          <OrderEditor
            key={creating ? 'new' : editId}
            d={current}
            initialLine={line}
            fromDetail={fromDetail}
            initial={creating ? 'create' : initial}
            o={o}
            loadingOptions={retrying}
            onReloadOptions={() => {
              setRetrying(true)
              retryOptions((n) => n + 1)
            }}
            onAttachmentSaved={(file, rowVer) => {
              const update = fromDetail ? setDetail : setEditorData
              update((prev) =>
                prev && prev === current
                  ? {
                      ...prev,
                      header: { ...prev.header, RowVer: rowVer },
                      files: prev.files.map((row) => (row.Id === file.Id ? file : row))
                    }
                  : prev
              )
              refresh((x) => x + 1)
            }}
            onReloadOrder={async () => {
              const data = await api<Detail>(root + '/' + editId, { cache: 'no-store' })
              const update = fromDetail ? setDetail : setEditorData
              update((prev) => (prev === current ? data : prev))
              return data
            }}
            close={() => {
              if (!fromDetail) setDetail(undefined)
              back()
            }}
            saved={(id, action) => {
              refresh((x) => x + 1)
              if (creating) {
                openEditor(id)
              } else if (action === 'submit-review') {
                back()
                void detail(id)
              }
            }}
          />
        ) : (
          <Space>
            {allowed ? loadError || '正在读取订单…' : '当前状态不可编辑'}
            <BackButton
              onClick={() => {
                setDetail(undefined)
                back()
              }}
            >
              返回列表
            </BackButton>
          </Space>
        ))}
      <section style={editing ? { display: 'none' } : undefined} className={styles.page}>
        {optionsIssue && (
          <Alert
            type="warning"
            showIcon
            title={
              optionsIssue === 'missing'
                ? tr(
                    'MissingStatuses',
                    '接口未返回订单状态，请检查 Bzss 服务版本。',
                    'Order statuses are missing. Check the Bzss service version.',
                    'لم تُرجع الخدمة حالات الطلب. تحقق من إصدار Bzss.'
                  )
                : optionsIssue === 'empty'
                  ? tr(
                      'EmptyStatuses',
                      '状态导航配置不完整，请检查订单状态和产品服务状态。',
                      'Check the order status definitions and service links.',
                      'تحقق من حالات الطلب وارتباطها بالخدمات.'
                    )
                  : tr(
                      'OptionsFailed',
                      '订单选项加载失败，请重试。',
                      'Could not load order options. Please retry.',
                      'تعذر تحميل خيارات الطلب. حاول مرة أخرى.'
                    )
            }
            action={
              <Button
                size="small"
                loading={retrying}
                onClick={() => {
                  setRetrying(true)
                  retryOptions((n) => n + 1)
                  refresh((n) => n + 1)
                }}
              >
                {tr('ReloadStatuses', '重新加载', 'Reload', 'إعادة التحميل')}
              </Button>
            }
          />
        )}
        <div ref={navRef} className={styles.nav}>
          <div
            className={styles.primary}
            role="group"
            aria-label={tr('Management', '一级状态', 'Order status', 'حالة الطلب')}
          >
            {tab('primary', all, count(result?.primary))}
            {tabs
              .filter((s) => s.StatusLevel === 1)
              .map((s) =>
                tab(
                  'primary',
                  s.DisplayName || s.Code || String(s.Statusi),
                  count(result?.primary, s.Statusi),
                  s.Statusi
                )
              )}
          </div>
          <div className={styles.secondaryGroup}>
            <div
              key={status ?? 'all'}
              className={styles.secondary}
              role="group"
              aria-label={tr('Tasks', '二级状态', 'Current tasks', 'المهام الحالية')}
            >
              {tab('all', all, count(result?.primary, status))}
              {tabs
                .filter(
                  (s) => s.StatusLevel === 2 && (status == null || parentStatus(s) === status)
                )
                .map((s) => {
                  const box = s.ObjectType === 2
                  return tab(
                    box ? 'container' : 'order',
                    s.DisplayName || s.Code || String(s.Statusi),
                    count(box ? result?.counts : result?.stages, s.Statusi),
                    s.Statusi
                  )
                })}
            </div>
          </div>
        </div>
        <section className={styles.queryPanel} aria-label="海运订单查询">
          <Form
            form={form}
            className={styles.search}
            onFinish={({
              range,
              ...rest
            }: {
              range?: dayjs.Dayjs[]
              servNameId?: number
              servTypeId?: number
              customerId?: number
              customsPortId?: number
              numbers?: string
            }) => {
              auto.cancel()
              if (rest.servTypeId !== filters.servTypeId || rest.servNameId !== filters.servNameId)
                choose('all')
              setFilters({
                ...rest,
                start: range?.[0]?.format('YYYY-MM-DD'),
                end: range?.[1]?.format('YYYY-MM-DD')
              })
              setPage(1)
            }}
          >
            <div className={styles.numberSearch}>
              <Form.Item name="numbers">
                <Input.TextArea
                  {...auto.composition}
                  onChange={(event) => auto.schedule(event.target.value)}
                  allowClear
                  autoSize={{ minRows: 1, maxRows: 4 }}
                  placeholder="订单号 / 提单号 / 柜号，逗号或换行分隔"
                />
              </Form.Item>
              <Button type="primary" data-action="query" onClick={() => form.submit()}>
                {ui('Button.Search')}
              </Button>
              <Button
                onClick={() => {
                  auto.cancel()
                  form.resetFields()
                  choose('all')
                  setFilters({})
                  setPage(1)
                }}
              >
                {ui('Button.Reset')}
              </Button>
            </div>
            {(
              [
                ['customerId', '客户', o.customers],
                ['customsPortId', '清关口岸', o.ports],
                ['servTypeId', '业务子类', o.types],
                ['servNameId', '产品服务', o.products]
              ] as const
            ).map(([k, title, rows]) => (
              <Form.Item key={k} name={k}>
                <Select
                  allowClear
                  showSearch={{ optionFilterProp: 'label' }}
                  placeholder={title}
                  options={rows.map(option)}
                />
              </Form.Item>
            ))}
            <Form.Item name="range">
              <DatePicker.RangePicker placeholder={['订单开始日期', '结束日期']} />
            </Form.Item>
          </Form>
          <div className={styles.summary}>
            <Space wrap>
              <Popover
                trigger="click"
                title="显示列"
                content={
                  <Checkbox.Group
                    className={styles.columns}
                    options={keys.map((value) => ({ value, label: columnLabels[value] }))}
                    value={columns[kind]}
                    onChange={(v) => {
                      if (!v.length) return
                      setColumns({ ...columns, [kind]: v })
                      localStorage.setItem('sea.' + kind, JSON.stringify(v))
                    }}
                  />
                }
              >
                <Button icon={<SettingOutlined />}>列设置</Button>
              </Popover>
              <Button icon={<DownloadOutlined />} onClick={download} loading={exporting}>
                {ui('Button.Export')}
              </Button>
              <small>
                {byBox
                  ? tr('Boxes', '按货柜显示 · 一柜一行', 'One row per container', 'صف لكل حاوية')
                  : tr('Orders', '按订单显示 · 一单一行', 'One row per order', 'صف لكل طلب')}
              </small>
            </Space>
            <Button
              type="primary"
              data-action="create"
              icon={<PlusOutlined />}
              onClick={() => {
                setDetail(undefined)
                navigate('/sea-orders/new')
              }}
            >
              新增海运订单
            </Button>
          </div>
        </section>
        <Table<Row>
          size="small"
          rowKey={byBox ? 'ContainerId' : 'OrderId'}
          loading={loading}
          scroll={{ x: 'max-content' }}
          dataSource={result?.items || []}
          columns={[
            ...visible.map((k) => ({
              key: k,
              title: columnLabels[k],
              ...(k === 'OrderId' ? { fixed: 'start' as const, width: 76 } : {}),
              render: (_: unknown, r: Row) => cell(r, k)
            })),
            {
              title: ui('Button.Actions'),
              fixed: 'end',
              key: 'actions',
              render: (_, r) => (
                <Space size={6}>
                  {!byBox &&
                    (r.OrderStatus === 10 ||
                      r.OrderStatus === 40 ||
                      (r.OrderStatus === 30 && r.OrderStage === 0)) && (
                      <Tooltip title={ui('Button.Edit')}>
                        <Button
                          size="small"
                          type="link"
                          aria-label={ui('Button.Edit')}
                          icon={<EditOutlined />}
                          onClick={() => openEditor(Number(r.OrderId))}
                        />
                      </Tooltip>
                    )}
                  {byBox &&
                  r.OrderStatus === 30 &&
                  ![95, 100].includes(Number(r.ContainerStatus)) ? (
                    <Button
                      type="link"
                      size="small"
                      onClick={() => detail(Number(r.OrderId), Number(r.ContainerId))}
                    >
                      处理此柜
                    </Button>
                  ) : (
                    <Tooltip title={ui('Button.Details')}>
                      <Button
                        type="link"
                        size="small"
                        aria-label={ui('Button.Details')}
                        icon={<EyeOutlined />}
                        onClick={() =>
                          detail(Number(r.OrderId), Number(r.ContainerId) || undefined)
                        }
                      />
                    </Tooltip>
                  )}
                </Space>
              )
            }
          ]}
          pagination={{
            current: page,
            pageSize: size,
            total: result?.total,
            showSizeChanger: true,
            showTotal: (n) => ui(byBox ? 'Table.Containers' : 'Table.Orders', { count: n }),
            onChange: (p, s) => {
              setPage(s === size ? p : 1)
              setSize(s)
            }
          }}
        />
        {d && (
          <DetailDrawer
            key={Number(d.header.Id)}
            d={d}
            o={o}
            hidden={editing}
            onRefresh={async () => {
              refresh((value) => value + 1)
              await detail(Number(d.header.Id), focus)
            }}
            edit={(e) => {
              if (
                ['edit', 'bill', 'invoice', 'goods', 'box'].includes(e.action) &&
                (d.header.Statusi !== 30 || d.header.Status1 === 0)
              ) {
                openEditor(
                  Number(d.header.Id),
                  e.action === 'edit' ? 'create' : (e.action as Tab),
                  ['box', 'goods'].includes(e.action) ? Number(e.row?.Id ?? -1) : undefined
                )
              } else setEdit(e)
            }}
            focus={focus}
            close={() => {
              setDetail(undefined)
              setFocus(undefined)
            }}
          />
        )}
        {edit && (
          <Command
            edit={edit}
            d={d}
            o={o}
            close={() => setEdit(undefined)}
            saved={(id) => {
              setEdit(undefined)
              refresh((x) => x + 1)
              void detail(id, focus)
            }}
          />
        )}
      </section>
    </>
  )
}
