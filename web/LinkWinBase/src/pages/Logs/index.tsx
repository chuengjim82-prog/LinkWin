import { useAutoSearch } from '@shared/hooks/useAutoSearch'
import { readPageSize, writePageSize } from '@shared/hooks/useListPreferences'
import PageDrawer from '@shared/components/PageDrawer'
import { usePageTitle } from '@/branding'
import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useState, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Button,
  DatePicker,
  Descriptions,
  Input,
  Select,
  Space,
  Table,
  Tag,
  Typography
} from 'antd'
import DataList, { type ListColumn } from '@shared/components/DataList'
import dayjs, { type Dayjs } from 'dayjs'
import {
  getLog,
  listLogs,
  type LogKind,
  type LogDetail,
  type LogQuery,
  type LogRow
} from '@/api/logs'
import styles from './Logs.module.css'

const kinds: LogKind[] = ['login', 'access', 'operation', 'exception', 'data-change']
function useLogText() {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  const labels: Record<string, string> = {
    id: text('Log.id'),
    eventId: text('Log.eventId'),
    traceId: text('Log.traceId'),
    serviceName: text('Log.serviceName'),
    appsId: text('Log.appsId'),
    appsCode: text('Log.appsCode'),
    appsName: text('Log.appsName'),
    userId: text('Log.userId'),
    userName: text('Log.userName'),
    nickName: text('Log.nickName'),
    sessionId: text('Log.sessionId'),
    clientIp: text('Log.clientIp'),
    createTime: text('Log.createTime'),
    remark: text('Log.remark'),
    loginType: text('Log.loginType'),
    loginTime: text('Log.loginTime'),
    isSuccess: text('Log.isSuccess'),
    failReason: text('Log.failReason'),
    browserName: text('Log.browserName'),
    osName: text('Log.osName'),
    deviceType: text('Log.deviceType'),
    userAgent: text('Log.userAgent'),
    requestMethod: text('Log.requestMethod'),
    requestHost: text('Log.requestHost'),
    requestPath: text('Log.requestPath'),
    requestQuery: text('Log.requestQuery'),
    requestBody: text('Log.requestBody'),
    contentType: text('Log.contentType'),
    contentLength: text('Log.contentLength'),
    controllerName: text('Log.controllerName'),
    actionName: text('Log.actionName'),
    referer: text('Log.referer'),
    browserVersion: text('Log.browserVersion'),
    ipAddress: text('Log.ipAddress'),
    isAuthenticated: text('Log.isAuthenticated'),
    requestTime: text('Log.requestTime'),
    responseTime: text('Log.responseTime'),
    statusCode: text('Log.statusCode'),
    resultCode: text('Log.resultCode'),
    resultMessage: text('Log.resultMessage'),
    elapsedMs: text('Log.elapsedMs'),
    responseLength: text('Log.responseLength'),
    moduleName: text('Log.moduleName'),
    operationType: text('Log.operationType'),
    operationName: text('Log.operationName'),
    businessId: text('Log.businessId'),
    businessNo: text('Log.businessNo'),
    operationContent: text('Log.operationContent'),
    exceptionType: text('Log.exceptionType'),
    exceptionMessage: text('Log.exceptionMessage'),
    stackTrace: text('Log.stackTrace'),
    innerException: text('Log.innerException'),
    databaseName: text('Log.databaseName'),
    tableName: text('Log.tableName'),
    tableDesc: text('Log.tableDesc'),
    recordId: text('Log.recordId'),
    changeType: text('Log.changeType'),
    beforeData: text('Log.beforeData'),
    afterData: text('Log.afterData'),
    changedFields: text('Log.changedFields')
  }

  const names: Record<string, string> = {
    LoginSuccess: text('Log.LoginSuccess'),
    LoginFail: text('Log.LoginFail'),
    Logout: text('Log.Logout'),
    SsoLogin: text('Log.SsoLogin'),
    SessionExpired: text('Log.SessionExpired'),
    AccessDenied: text('Log.AccessDenied'),
    ChangePassword: text('Log.ChangePassword'),
    Create: text('Log.Create'),
    Update: text('Log.Update'),
    Delete: text('Log.Delete'),
    SoftDelete: text('Log.SoftDelete'),
    Upload: text('Log.Upload'),
    Download: text('Log.Download'),
    Approve: text('Log.Approve'),
    Unapprove: text('Log.Unapprove'),
    Import: text('Log.Import'),
    Export: text('Log.Export')
  }
  const headings: Record<LogKind, [string, string, string]> = {
    login: [text('Log.loginType'), text('Log.failReason'), text('Log.browserName')],
    access: [text('Log.requestMethod'), text('Log.requestPath'), text('Log.serviceName')],
    operation: [text('Log.operationType'), text('Log.operationName'), text('Log.moduleName')],
    exception: [text('Log.exceptionType'), text('Log.ExceptionSummary'), text('Log.requestPath')],
    'data-change': [text('Log.changeType'), text('Log.Table'), text('Log.databaseName')]
  }

  function pretty(value: unknown) {
    if (typeof value === 'boolean') return ui(value ? 'Form.Yes' : 'Form.No')
    return formatValue(value)
  }
  return { labels, names, headings, pretty, text, ui }
}
function parse(value: unknown): unknown {
  if (typeof value !== 'string') return value
  try {
    return JSON.parse(value)
  } catch {
    return value
  }
}
function formatValue(value: unknown) {
  if (value == null) return '—'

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
  const { pretty, text } = useLogText()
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
        { title: text('Log.Field'), dataIndex: 'key' },
        { title: text('Log.beforeData'), dataIndex: 'old' },
        { title: text('Log.afterData'), dataIndex: 'next' }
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
  const { labels, pretty, text } = useLogText()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Space wrap>
        {text('Log.Related')}{' '}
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
              {text(`Log.${k}`)}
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
              label: Object.hasOwn(labels, key) ? labels[key] : key,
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
  const { ui, text, names, headings } = useLogText()
  const pageTitle = usePageTitle(text(`Log.${kind}`))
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
      size: readPageSize('logs/' + kind),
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
  const columns: ListColumn<LogRow>[] = [
    { key: 'time', title: text('Log.Time'), width: 185, render: (r) => date(r.createTime) },
    {
      key: 'app',
      title: ui('Form.App'),
      width: 130,
      render: (r) => r.appsName || r.appsCode || '—'
    },
    {
      key: 'user',
      title: text('Log.User'),
      width: 130,
      render: (r) => r.userName || r.nickName || text('Log.Anonymous')
    },
    {
      key: 'category',
      title: category,
      width: 145,
      render: (r) => (Object.hasOwn(names, r.category) ? names[r.category] : r.category)
    },
    { key: 'summary', title: summary, width: 230, render: (r) => r.summary || '—' },
    { key: 'source', title: source, width: 165, render: (r) => r.source || '—' },
    { key: 'ip', title: text('Log.clientIp'), width: 144, render: (r) => r.clientIp || '—' }
  ]
  if (kind === 'access')
    columns.push(
      { key: 'http', title: 'HTTP', width: 75, render: (r) => r.statusCode ?? '—' },
      {
        key: 'duration',
        title: text('Log.Duration'),
        width: 112,
        render: (r) =>
          r.elapsedMs == null ? (
            '—'
          ) : (
            <Tag color={r.elapsedMs >= 1000 ? 'orange' : 'default'}>{r.elapsedMs} ms</Tag>
          )
      }
    )
  if (kind !== 'data-change')
    columns.push({
      key: 'result',
      title: text('Log.Result'),
      width: 100,
      render: (r) =>
        r.isSuccess == null ? (
          '—'
        ) : (
          <Tag color={r.isSuccess ? 'green' : 'red'}>
            {r.isSuccess ? text('Log.Success') : text('Log.Failed')}
          </Tag>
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
        onChange={(v) => {
          update(key, v)
          auto.schedule('')
        }}
        options={options.map(([value = '', label = '']) => ({ value, label }))}
      />
    )
  }
  function load(next: LogQuery) {
    setBusy(true)
    setFailed(false)
    setQuery(next)
  }
  const filters = (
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
        placeholder={[text('LogDashboard.Start'), text('LogDashboard.End')]}
        showTime
        classNames={{ popup: { root: styles.rangePopup ?? '' } }}
        allowClear={false}
        onChange={(v) => {
          if (v?.[0] && v[1]) {
            update('loginSlot')
            setRange([v[0], v[1]])
            auto.schedule('')
          }
        }}
      />
      {kind === 'login' && draft.loginSlot && (
        <Tag
          closable
          onClose={() => {
            update('loginSlot')
            auto.schedule('')
          }}
        >
          {range[0].add(Number(draft.loginSlot), 'hour').format('ddd HH:00')}
        </Tag>
      )}
      {select('appsCode', ui('Form.AllApps'), [
        ['BASE', text('Log.Base')],
        ['BZSS', text('Log.Bzss')],
        ['FINS', text('Log.Fins')]
      ])}
      {kind === 'login' &&
        select('loginOnly', text('Log.AllEvents'), [['true', text('Log.Attempts')]])}
      {kind === 'access' &&
        select(
          'requestMethod',
          text('Log.requestMethod'),
          ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'].map((x) => [x, x])
        )}
      {['access', 'login', 'operation'].includes(kind) &&
        select('isSuccess', ui('Form.AllResults'), [
          ['true', text('Log.Success')],
          ['false', text('Log.Failed')]
        ])}
      {Object.entries({
        userName: text('Log.Account'),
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
          aria-keyshortcuts="/"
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
  )
  return (
    <section className={styles.page} aria-label={pageTitle}>
      <DataList<LogRow>
        resourceKey={'logs/' + kind}
        stickyHeader
        filters={filters}
        columns={columns}
        dataSource={page.items}
        loading={busy}
        error={failed ? text('Log.Error') : ''}
        retry={() => load({ ...query })}
        actions={(row) => (
          <Button type="link" size="small" onClick={() => void show(row)}>
            {ui('Button.Details')}
          </Button>
        )}
        page={{
          current: query.page,
          size: query.size,
          total: page.total,
          onChange: (page, size) => {
            if (size !== query.size) writePageSize('logs/' + kind, size)
            load({ ...query, page, size })
          }
        }}
      />
      <PageDrawer
        title={text('Log.Detail', { title: pageTitle })}
        size="min(760px, 100vw)"
        open={!!detail}
        onClose={() => {
          serial.current++
          setDetail(undefined)
        }}
      >
        {detail && <Detail data={detail} kind={kind} />}
      </PageDrawer>
    </section>
  )
}
