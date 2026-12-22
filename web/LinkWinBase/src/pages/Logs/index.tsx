import { useAutoSearch } from '@shared/hooks/useAutoSearch'
import PageDrawer from '@shared/components/PageDrawer'
import { usePageTitle } from '@/branding'
import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useState, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Alert,
  Button,
  Card,
  DatePicker,
  Descriptions,
  Input,
  Select,
  Space,
  Table,
  Tag,
  Typography
} from 'antd'
import type { TableColumnsType } from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import {
  getLog,
  listLogs,
  logTitles,
  type LogKind,
  type LogDetail,
  type LogQuery,
  type LogRow
} from '@/api/logs'
import styles from './Logs.module.css'

const labels: Record<string, string> = {
  id: '日志编号',
  eventId: '事件编号',
  traceId: '请求追踪号',
  serviceName: '服务',
  appsId: '应用ID',
  appsCode: '应用编码',
  appsName: '应用名称',
  userId: '用户ID',
  userName: '登录账号',
  nickName: '昵称',
  sessionId: '会话编号',
  clientIp: '客户端IP',
  createTime: '创建时间',
  remark: '备注',
  loginType: '登录类型',
  loginTime: '登录时间',
  isSuccess: '是否成功',
  failReason: '失败原因',
  browserName: '浏览器',
  osName: '操作系统',
  deviceType: '设备类型',
  userAgent: '客户端标识',
  requestMethod: '请求方式',
  requestHost: '主机',
  requestPath: '请求路径',
  requestQuery: '查询参数',
  requestBody: '请求内容',
  contentType: '内容类型',
  contentLength: '请求字节',
  controllerName: '控制器',
  actionName: '动作',
  referer: '来源路径',
  browserVersion: '浏览器版本',
  ipAddress: 'IP归属地',
  isAuthenticated: '是否登录',
  requestTime: '请求时间',
  responseTime: '响应时间',
  statusCode: 'HTTP状态',
  resultCode: '业务码',
  resultMessage: '结果消息',
  elapsedMs: '耗时毫秒',
  responseLength: '响应字节',
  moduleName: '模块',
  operationType: '操作类型',
  operationName: '操作名称',
  businessId: '业务ID',
  businessNo: '业务编号',
  operationContent: '操作说明',
  exceptionType: '异常类型',
  exceptionMessage: '异常说明',
  stackTrace: '异常堆栈',
  innerException: '内部异常',
  databaseName: '数据库',
  tableName: '表名',
  tableDesc: '表说明',
  recordId: '记录ID',
  changeType: '变更类型',
  beforeData: '变更前',
  afterData: '变更后',
  changedFields: '变更字段'
}
const kinds: LogKind[] = ['login', 'access', 'operation', 'exception', 'data-change']
const names: Record<string, string> = {
  LoginSuccess: '登录成功',
  LoginFail: '登录失败',
  Logout: '退出登录',
  SsoLogin: '会话恢复',
  SessionExpired: '会话失效',
  AccessDenied: '拒绝访问',
  ChangePassword: '修改密码',
  Create: '新增',
  Update: '修改',
  Delete: '删除',
  SoftDelete: '逻辑删除',
  Upload: '上传',
  Download: '下载',
  Approve: '审核',
  Unapprove: '反审核',
  Import: '导入',
  Export: '导出'
}
const headings: Record<LogKind, string[]> = {
  login: ['登录类型', '失败原因', '浏览器'],
  access: ['请求方式', '请求路径', '服务'],
  operation: ['操作类型', '操作名称', '模块'],
  exception: ['异常类型', '异常信息', '请求路径'],
  'data-change': ['变更类型', '数据表', '数据库']
}
function parse(value: unknown): unknown {
  if (typeof value !== 'string') return value
  try {
    return JSON.parse(value)
  } catch {
    return value
  }
}
function pretty(value: unknown) {
  if (value == null) return '—'
  if (typeof value === 'boolean') return value ? '是' : '否'
  return typeof value === 'string' || typeof value === 'number'
    ? String(value)
    : JSON.stringify(value, null, 2)
}
function fields(value: unknown): Map<string, unknown> {
  const parsed = parse(value)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return new Map()
  return new Map(Object.entries(parsed))
}
function Changes({ data }: { data: LogDetail }) {
  const before = fields(data.beforeData)
  const after = fields(data.afterData)
  const changed = parse(data.changedFields)
  const keys = Array.from(new Set([...before.keys(), ...after.keys()]))
  return (
    <Table
      size="small"
      pagination={false}
      rowKey="key"
      scroll={{ x: 500 }}
      dataSource={keys.map((key) => ({
        key,
        old: pretty(before.get(key)),
        next: pretty(after.get(key))
      }))}
      rowClassName={(row) =>
        Array.isArray(changed) && changed.includes(row.key) ? (styles.delta ?? '') : ''
      }
      columns={[
        { title: '字段', dataIndex: 'key' },
        { title: '变更前', dataIndex: 'old' },
        { title: '变更后', dataIndex: 'next' }
      ]}
    />
  )
}
function date(value: string) {
  return dayjs(/[zZ]|[+-]\d\d:\d\d$/.test(value) ? value : value + 'Z').format(
    'YYYY-MM-DD HH:mm:ss.SSS'
  )
}
function Detail({ data, kind }: { data: LogDetail; kind: LogKind }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Space wrap>
        关联查询{' '}
        {kinds
          .filter((k) => k !== kind)
          .map((k) => (
            <Button
              size="small"
              key={k}
              onClick={() => {
                const q = new URLSearchParams()
                q.set('traceId', String(data.traceId))
                for (const key of ['start', 'end']) {
                  const v = params.get(key)
                  if (v) q.set(key, v)
                }
                void navigate('/logs/' + k + '?' + q.toString())
              }}
            >
              {t('Common.Menu', `logs.${k}`, logTitles[k])}
            </Button>
          ))}
      </Space>
      {kind === 'data-change' && <Changes data={data} />}
      <Descriptions
        bordered
        size="small"
        column={1}
        items={Object.entries(data)
          .filter(([key, v]) => v != null && key !== 'eventId')
          .map(([key, v]) => {
            const text =
              key.endsWith('Time') && typeof v === 'string'
                ? date(v)
                : pretty(
                    [
                      'requestQuery',
                      'requestBody',
                      'beforeData',
                      'afterData',
                      'changedFields'
                    ].includes(key)
                      ? parse(v)
                      : v
                  )
            return {
              key,
              label: labels[key] ?? key,
              children: (
                <Typography.Paragraph
                  className={styles.value ?? ''}
                  copyable={['traceId', 'stackTrace', 'beforeData', 'afterData'].includes(key)}
                >
                  {text}
                </Typography.Paragraph>
              )
            }
          })}
      />
    </Space>
  )
}

export default function Logs({ kind }: { kind: LogKind }) {
  const [params, setParams] = useSearchParams()
  return <List key={kind + params.toString()} kind={kind} params={params} apply={setParams} />
}
function List({
  kind,
  params,
  apply
}: {
  kind: LogKind
  params: URLSearchParams
  apply: (q: URLSearchParams) => void
}) {
  const { ui } = useLanguage()
  const pageTitle = usePageTitle(logTitles[kind])
  const [draft, setDraft] = useState(() => Object.fromEntries(params))
  const [range, setRange] = useState<[Dayjs, Dayjs]>(() => [
    params.has('start') ? dayjs(params.get('start')) : dayjs().subtract(7, 'day'),
    params.has('end') ? dayjs(params.get('end')) : dayjs()
  ])
  function buildQuery(values: URLSearchParams): LogQuery {
    return {
      ...(kind === 'login' && values.has('loginSlot')
        ? { loginSlot: Number(values.get('loginSlot')) }
        : {}),
      ...(kind === 'login' && values.get('loginOnly') === 'true' ? { loginOnly: true } : {}),
      page: 1,
      size: 20,
      start: range[0].toISOString(),
      end: range[1].toISOString(),
      ...Object.fromEntries(
        ['appsCode', 'userName', 'traceId', 'keyword', 'requestMethod']
          .filter((k) => values.get(k))
          .map((k) => [k, values.get(k)])
      ),
      ...(values.get('isSuccess') ? { isSuccess: values.get('isSuccess') === 'true' } : {})
    }
  }

  const [query, setQuery] = useState<LogQuery>(() => buildQuery(params))
  function searchParams() {
    const q = new URLSearchParams()
    for (const [k, v] of Object.entries(draft)) if (v.trim()) q.set(k, v.trim())
    q.set('start', range[0].toISOString())
    q.set('end', range[1].toISOString())
    q.set('r', Date.now().toString())
    return q
  }
  const [page, setPage] = useState<{ items: LogRow[]; total: number }>({ items: [], total: 0 })
  const [busy, setBusy] = useState(true)
  const [failed, setFailed] = useState(false)
  // 输入时原地更新，避免路由参数变化导致整个列表重挂载、输入框失焦。
  const auto = useAutoSearch(() => {
    setBusy(true)
    setFailed(false)
    setQuery({ ...buildQuery(searchParams()), size: query.size })
  })
  const [detail, setDetail] = useState<LogDetail>()
  const serial = useRef(0)
  useEffect(() => {
    let current = true
    listLogs(kind, query)
      .then((result) => {
        if (current) setPage(result)
      })
      .catch(() => {
        if (current) setFailed(true)
      })
      .finally(() => {
        if (current) setBusy(false)
      })
    return () => {
      current = false
    }
  }, [kind, query])
  async function show(row: LogRow) {
    const id = ++serial.current
    try {
      const value = await getLog(kind, row.id)
      if (id === serial.current) setDetail(value)
    } catch {
      /* shared API notification */
    }
  }
  const [category, summary, source] = headings[kind]
  const columns: TableColumnsType<LogRow> = [
    { title: '时间', width: 195, render: (_: unknown, r) => date(r.createTime) },
    {
      title: ui('Form.App'),
      width: 110,
      render: (_: unknown, r) => r.appsName || r.appsCode || '—'
    },
    {
      title: '用户',
      width: 125,
      ellipsis: true,
      render: (_: unknown, r) => r.userName || r.nickName || '匿名'
    },
    {
      title: category,
      width: 145,
      ellipsis: true,
      render: (_: unknown, r) => names[r.category] ?? r.category
    },
    { title: summary, width: 230, ellipsis: true, dataIndex: 'summary' },
    { title: source, width: 165, ellipsis: true, dataIndex: 'source' },
    { title: '客户端 IP', dataIndex: 'clientIp', width: 136 }
  ]
  if (kind === 'access')
    columns.push(
      { title: 'HTTP', dataIndex: 'statusCode', width: 75 },
      {
        title: '耗时',
        width: 100,
        render: (_: unknown, r) => (
          <Tag color={(r.elapsedMs ?? 0) >= 1000 ? 'orange' : 'default'}>{r.elapsedMs} ms</Tag>
        )
      }
    )
  if (kind !== 'data-change')
    columns.push({
      title: '结果',
      width: 80,
      render: (_: unknown, r) => (
        <Tag color={r.isSuccess ? 'green' : 'red'}>{r.isSuccess ? '成功' : '失败'}</Tag>
      )
    })
  columns.push({
    title: ui('Button.Actions'),
    width: 76,
    fixed: 'end',
    render: (_: unknown, r) => (
      <Button type="link" size="small" onClick={() => void show(r)}>
        {ui('Button.Details')}
      </Button>
    )
  })
  function update(key: string, value?: string) {
    setDraft((old) => ({ ...old, [key]: value ?? '' }))
  }
  function select(key: string, title: string, options: string[][]) {
    return (
      <Select<string | undefined>
        aria-label={title}
        style={{ width: 130 }}
        placeholder={title}
        allowClear
        value={draft[key] || undefined}
        onChange={(v) => update(key, v)}
        options={options.map(([value = '', label = '']) => ({ value, label }))}
      />
    )
  }
  return (
    <Card className={styles.page ?? ''} title={pageTitle}>
      <form
        className={styles.filters}
        onSubmit={(e) => {
          e.preventDefault()
          auto.cancel()
          apply(searchParams())
        }}
      >
        <DatePicker.RangePicker
          value={range}
          showTime
          allowClear={false}
          onChange={(v) => {
            if (v?.[0] && v[1]) {
              update('loginSlot')
              setRange([v[0], v[1]])
            }
          }}
        />
        {kind === 'login' && draft.loginSlot && (
          <Tag closable onClose={() => update('loginSlot')}>
            {range[0].add(Number(draft.loginSlot), 'hour').format('ddd HH:00')}
          </Tag>
        )}
        {select('appsCode', ui('Form.AllApps'), [
          ['BASE', '管理后台'],
          ['BZSS', '业务系统'],
          ['FINS', '财务系统']
        ])}
        {kind === 'login' && select('loginOnly', '全部登录事件', [['true', '仅登录成功和失败']])}
        {kind === 'access' &&
          select(
            'requestMethod',
            '请求方式',
            ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'].map((x) => [x, x])
          )}
        {['access', 'login', 'operation'].includes(kind) &&
          select('isSuccess', ui('Form.AllResults'), [
            ['true', '成功'],
            ['false', '失败']
          ])}
        {Object.entries({
          userName: '账号或昵称',
          traceId: 'TraceId'
        }).map(([key, title]) => (
          <Input
            key={key}
            aria-label={title}
            allowClear
            {...auto.composition}
            className={styles.secondary}
            placeholder={title}
            value={draft[key] ?? ''}
            onChange={(e) => {
              update(key, e.target.value)
              auto.schedule(e.target.value)
            }}
          />
        ))}
        <div className={styles.keywordRow}>
          <Input
            {...auto.composition}
            allowClear
            aria-label={ui('Button.Keyword')}
            placeholder={ui('Button.Keyword')}
            value={draft.keyword ?? ''}
            onChange={(e) => {
              update('keyword', e.target.value)
              auto.schedule(e.target.value)
            }}
          />
          <Button type="primary" data-action="query" htmlType="submit">
            {ui('Button.Search')}
          </Button>
          <Button onClick={() => apply(new URLSearchParams({ r: Date.now().toString() }))}>
            {ui('Button.Reset')}
          </Button>
        </div>
      </form>
      {failed ? (
        <Alert type="error" title="日志加载失败，请检查权限或重新查询" />
      ) : (
        <Table<LogRow>
          rowKey="id"
          size="small"
          columns={columns}
          loading={busy}
          dataSource={page.items}
          scroll={{ x: 'max-content' }}
          pagination={{
            current: query.page,
            pageSize: query.size,
            total: page.total,
            showSizeChanger: true,
            showTotal: (n) => ui('Table.Total', { count: n }),
            onChange: (p, size) => {
              setBusy(true)
              setFailed(false)
              setQuery({ ...query, page: size === query.size ? p : 1, size })
            }
          }}
        />
      )}
      <PageDrawer
        title={logTitles[kind] + '详情'}
        size="min(760px, 100vw)"
        open={!!detail}
        onClose={() => {
          serial.current++
          setDetail(undefined)
        }}
      >
        {detail && <Detail data={detail} kind={kind} />}
      </PageDrawer>
    </Card>
  )
}
