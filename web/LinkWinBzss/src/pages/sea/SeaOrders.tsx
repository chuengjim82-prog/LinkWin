import { useEffect, useState, useMemo, useRef } from 'react'
import OrderEditor from './OrderEditor'
import type { Tab } from './editor'
import { useNavigate, useLocation } from 'react-router-dom'
import {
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
  management,
  option,
  post,
  root,
  stages,
  states,
  type Result,
  type Detail,
  type Options,
  type Row
} from './model'
import Command, { type Edit } from './Command'
import DetailDrawer from './DetailDrawer'
import styles from './Sea.module.css'

const empty: Options = {
  customers: [],
  types: [],
  suppliers: [],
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
  const editId = Number(new URLSearchParams(location.search).get('edit'))
  const editing = !creating && editId > 0
  const editor = creating || editing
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
  const [o, setOptions] = useState(empty)
  const [status, setStatus] = useState<number>()
  const [scope, setScope] = useState('all')
  const [code, setCode] = useState<number>()
  const [filters, setFilters] = useState({})
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(20)
  const [result, setResult] = useState<Result>()
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [visited, setVisited] = useState(!editor)
  if (!editor && !visited) setVisited(true)
  const [revision, refresh] = useState(0)
  const [d, setDetail] = useState<Detail>()
  const [edit, setEdit] = useState<Edit>()
  const [focus, setFocus] = useState<number>()
  const [columns, setColumns] = useState(() => ({
    order: getColumns('order') || orderKeys,
    box: getColumns('box') || boxKeys
  }))
  const [now, setNow] = useState(() => Date.now())
  const byBox = scope === 'container' || scope === 'history'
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
    api<Options>(root + '/options')
      .then(setOptions)
      .catch((e) => message.error(e.message))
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
      .catch((e) => {
        if (live) {
          if (!background) setResult(undefined)
          message.error(e.message)
        }
      })
      .finally(() => {
        if (live) setLoading(false)
      })
    return () => {
      live = false
    }
  }, [visited, query, revision])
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
      const lines = [visible.map((k) => csv(labels[k])).join(',')]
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
    if (byBox !== (next === 'container' || next === 'history')) {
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
        <Tag
          color={
            ['异常', '已退港', '已退回'].includes(v) ? 'red' : v === '已完成' ? 'green' : 'blue'
          }
        >
          {v}
        </Tag>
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
  const current = editing && d?.header.Id === editId ? d : undefined
  useEffect(() => {
    if (!editing || current) return
    let active = true
    api<Detail>(root + '/' + editId)
      .then((data) => {
        if (active) setDetail(data)
      })
      .catch((e) => {
        if (active) setLoadError(e.message)
      })
    return () => {
      active = false
    }
  }, [editing, current, editId])
  function openEditor(id: number, tab: Tab = 'create', line?: number) {
    setLoadError('')
    navigate('/sea-orders?edit=' + id, { state: { tab, line, fromDetail: !!d } })
  }
  const allowed =
    !current ||
    [0, 40].includes(Number(current.header.Statusi)) ||
    (current.header.Statusi === 30 && current.header.Status1 === 0)
  return (
    <>
      {editor &&
        (creating || (current && allowed) ? (
          <OrderEditor
            key={creating ? 'new' : editId}
            d={current}
            initialLine={location.state?.line}
            fromDetail={location.state?.fromDetail}
            initial={creating ? 'create' : (location.state?.tab ?? 'create')}
            o={o}
            close={() => {
              if (!location.state?.fromDetail) setDetail(undefined)
              back()
            }}
            saved={(id) => {
              refresh((x) => x + 1)
              back()
              void detail(id)
            }}
          />
        ) : (
          <Space>
            {allowed ? loadError || '正在读取订单…' : '当前状态不可编辑'}
            <Button
              onClick={() => {
                setDetail(undefined)
                back()
              }}
            >
              返回列表
            </Button>
          </Space>
        ))}
      <section style={editor ? { display: 'none' } : undefined} className={styles.page}>
        {' '}
        <div ref={navRef} className={styles.nav}>
          <div className={styles.primary} role="group" aria-label="一级状态">
            {tab('primary', '全部', count(result?.primary))}
            {[10, 20, 30, 40, 90].map((n) =>
              tab('primary', management[n], count(result?.primary, n), n)
            )}
          </div>
          <div className={styles.secondaryGroup}>
            <div
              key={status ?? 'all'}
              className={styles.secondary}
              role="group"
              aria-label="二级状态"
            >
              {tab('all', '全部', count(result?.primary, status))}
              {[0, 10, 20, 30].map((n) => tab('order', stages[n], count(result?.stages, n), n))}
              {[20, 30, 50, 60].map((n) =>
                tab('container', states[n], count(result?.counts, n), n)
              )}
              {tab('history', '已签收', Number(result?.history.Signed || 0), 70)}
              {tab('container', states[80], count(result?.counts, 80), 80)}
              {tab('history', '已还柜', Number(result?.history.Returned || 0), 90)}
            </div>
          </div>
        </div>
        <section className={styles.queryPanel} aria-label="海运订单查询">
          <Form
            form={form}
            className={styles.search}
            onFinish={({ range, ...rest }) => {
              setFilters({
                ...rest,
                start: range?.[0]?.format('YYYY-MM-DD'),
                end: range?.[1]?.format('YYYY-MM-DD')
              })
              setPage(1)
            }}
          >
            <Form.Item name="numbers">
              <Input.TextArea
                allowClear
                autoSize={{ minRows: 1, maxRows: 4 }}
                placeholder="订单号 / 提单号 / 柜号，逗号或换行分隔"
              />
            </Form.Item>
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
              <Button type="primary" data-action="query" onClick={() => form.submit()}>
                查询
              </Button>
              <Button
                onClick={() => {
                  form.resetFields()
                  setFilters({})
                  setPage(1)
                }}
              >
                重置
              </Button>
              <Popover
                trigger="click"
                title="显示列"
                content={
                  <Checkbox.Group
                    className={styles.columns}
                    options={keys.map((value) => ({ value, label: labels[value] }))}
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
                导出
              </Button>
              <small>{byBox ? '按货柜显示 · 一柜一行' : '按订单显示 · 一单一行'}</small>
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
              title: labels[k],
              ...(k === 'OrderId' ? { fixed: 'start' as const, width: 76 } : {}),
              render: (_: unknown, r: Row) => cell(r, k)
            })),
            {
              title: '操作',
              fixed: 'end',
              key: 'actions',
              render: (_, r) => (
                <Space size={6}>
                  {!byBox &&
                    (r.OrderStatus === 0 ||
                      r.OrderStatus === 40 ||
                      (r.OrderStatus === 30 && r.OrderStage === 0)) && (
                      <Tooltip title="编辑">
                        <Button
                          size="small"
                          type="link"
                          aria-label="编辑"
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
                    <Tooltip title="详情">
                      <Button
                        type="link"
                        size="small"
                        aria-label="详情"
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
            showTotal: (n) => '共 ' + n + (byBox ? ' 柜' : ' 单'),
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
            hidden={editor}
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
