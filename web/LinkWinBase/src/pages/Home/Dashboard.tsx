import { lazy, Suspense, useEffect, useState, memo } from 'react'
import useLanguage from '@shared/i18n/useLanguage'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, DatePicker, Empty, Segmented, Select, Spin, theme } from 'antd'
import {
  ReloadOutlined,
  ClockCircleOutlined,
  ArrowRightOutlined,
  ArrowLeftOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { formatInstant } from '@shared/timeZone'
import type { DashboardFilter, DashboardData, LogKind } from '@/types/Logs/Log'
import { fetchGrantedApps } from '@/api/Auth/Login'
import { loadDashboard } from '@/api/Logs/Log'
import { period, summarize, logPath } from './stats'
import styles from './Dashboard.module.css'

const loadCharts = () => import('./Charts')
const Charts = lazy(loadCharts)

type Snapshot = { filter: DashboardFilter; data: DashboardData; updated: string }
function Spark({ values, color }: { values: number[]; color: string }) {
  const max = Math.max(1, ...values)
  const points = values
    .map((v, i) => (i * 100) / (values.length - 1) + ',' + (29 - (26 * v) / max))
    .join(' ')
  return (
    <svg aria-hidden viewBox="0 0 100 32" preserveAspectRatio="none">
      <polygon fill={color} opacity=".13" points={'0,32 ' + points + ' 100,32'} />
      <polyline
        points={points}
        stroke={color}
        fill="none"
        strokeWidth="1.8"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
const Report = memo(function Report({
  snapshot,
  apps
}: {
  snapshot: Snapshot
  apps: Map<string, string>
}) {
  const {
    rtl,
    base,
    reference: { text }
  } = useLanguage()
  const { token } = theme.useToken()
  const navigate = useNavigate()
  const { data, filter } = snapshot
  const stats = summarize(data.buckets, filter)
  function open(kind: LogKind, extra?: Record<string, string>) {
    if (extra?.start && extra.start === extra.end) return
    void navigate(logPath(kind, filter, extra))
  }
  return (
    <>
      <div className={styles.cards}>
        {stats.cards.map((c) => {
          const color = token[c.color]
          return (
            <button key={c.kind} onClick={() => open(c.kind)}>
              <span>
                <i style={{ background: color }} />
                {text(`LogDashboard.${c.kind}`)}
              </span>
              <strong>
                {c.total.toLocaleString(base === 'ar' ? 'ar' : base === 'en' ? 'en' : 'zh')}
              </strong>
              <Spark color={color} values={c.values} />
            </button>
          )
        })}
      </div>
      <div className={styles.grid}>
        <Suspense fallback={<Spin />}>
          <Charts stats={stats} apps={apps} open={open} />
        </Suspense>
        <article className={styles.panel}>
          <h2>
            {text('LogDashboard.Recent')}
            <button onClick={() => open('exception')}>
              {text('LogDashboard.All')}{' '}
              {rtl ? <ArrowLeftOutlined aria-hidden /> : <ArrowRightOutlined aria-hidden />}
            </button>
          </h2>
          {data.recent.length ? (
            data.recent.map((r) => (
              <button
                className={styles.row}
                key={r.id}
                title={r.source || r.category}
                onClick={() =>
                  open('exception', r.traceId ? { traceId: r.traceId } : { keyword: r.category })
                }
              >
                <time>{formatInstant(r.createTime).slice(5, 16)}</time>
                <span>{r.category?.split('.').at(-1)}</span>
                <small>{r.appsName || r.appsCode || r.serviceName}</small>
              </button>
            ))
          ) : (
            <div className={styles.blank}>
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={text('LogDashboard.NoExceptions')}
              />
            </div>
          )}
        </article>
      </div>
    </>
  )
})

export default function Dashboard() {
  const {
    ui,
    langCode,
    timeZone,
    reference: { text }
  } = useLanguage()
  const [days, setDays] = useState(7)
  const [custom, setCustom] = useState<[string, string]>()
  const [app, setApp] = useState('')
  const [apps, setApps] = useState(new Map<string, string>())
  const [latest, setSnapshot] = useState<Snapshot>()
  const snapshot = latest?.filter.timeZone === timeZone ? latest : undefined
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(true)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    // 等待当前挂载完成，避免开发模式重复挂载时发送两次请求。
    queueMicrotask(() => {
      if (!active) return
      // 图表依赖和统计请求并行加载，预加载失败时由 lazy 在渲染时重试。
      void loadCharts().catch(() => undefined)
      void fetchGrantedApps()
        .then((rows) => {
          if (active)
            setApps(
              new Map(
                rows.filter((a) => a.appsCode).map((a) => [a.appsCode, a.appsName || a.appsCode])
              )
            )
        })
        .catch(() => {
          /* API notification */
        })
    })
    return () => {
      active = false
    }
  }, [langCode])
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    let pending = false
    async function refresh() {
      if (pending || signal.aborted) return
      pending = true
      setLoading(true)
      const filter = { ...period(days, custom, timeZone), ...(app ? { appsCode: app } : {}) }
      try {
        const data = await loadDashboard(filter, signal)
        if (!signal.aborted) {
          setSnapshot({ filter, data, updated: formatInstant(Date.now(), timeZone).slice(11) })
          setError(false)
        }
      } catch {
        if (!signal.aborted) setError(true)
      } finally {
        pending = false
        if (!signal.aborted) setLoading(false)
      }
    }
    queueMicrotask(() => void refresh())
    function tick() {
      if (!document.hidden) void refresh()
    }
    const timer = window.setInterval(tick, 60000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      controller.abort()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [days, custom, app, revision, timeZone])
  function reset() {
    setSnapshot(undefined)
    setError(false)
    setLoading(true)
    setRevision((v) => v + 1)
  }
  return (
    <section className={styles.dashboard} aria-label={text('Home.Title')}>
      <header className={styles.toolbar}>
        <div>
          <h1>{text('LogDashboard.Title')}</h1>
          <small>
            <ClockCircleOutlined aria-hidden />
            {snapshot ? text('LogDashboard.Updated', { time: snapshot.updated }) + ' · ' : ''}
            {text('LogDashboard.Auto')}
          </small>
        </div>
        <div className={styles.presets}>
          <Select
            aria-label={text('LogDashboard.Filter')}
            value={app}
            options={[
              { label: ui('Form.AllApps'), value: '' },
              ...[...apps].map(([value, label]) => ({ value, label }))
            ]}
            onChange={(v) => {
              setApp(v)
              reset()
            }}
          />
          <Segmented
            value={custom ? 0 : days}
            options={[
              { label: text('LogDashboard.Today'), value: 1 },
              { label: text('LogDashboard.Week'), value: 7 },
              { label: text('LogDashboard.Month'), value: 30 }
            ]}
            onChange={(v) => {
              setDays(v)
              setCustom(undefined)
              reset()
            }}
          />
        </div>
        <div className={styles.dates}>
          <DatePicker.RangePicker
            aria-label={text('LogDashboard.Custom')}
            classNames={{ popup: { root: styles.rangePopup ?? '' } }}
            placeholder={[text('LogDashboard.Start'), text('LogDashboard.End')]}
            value={custom ? [dayjs(custom[0]), dayjs(custom[1])] : null}
            disabledDate={(d, { from }) =>
              d.isAfter(dayjs(formatInstant(Date.now(), timeZone)), 'day') ||
              (!!from && Math.abs(d.startOf('day').diff(from.startOf('day'), 'day')) > 30)
            }
            onChange={(v) => {
              setCustom(
                v?.[0] && v[1] ? [v[0].format('YYYY-MM-DD'), v[1].format('YYYY-MM-DD')] : undefined
              )
              reset()
            }}
          />
          <Button
            aria-label={text('LogDashboard.Refresh')}
            icon={<ReloadOutlined />}
            loading={loading}
            onClick={() => setRevision((v) => v + 1)}
          />
        </div>
      </header>
      {error && (
        <Alert
          type="warning"
          showIcon
          title={snapshot ? text('LogDashboard.Stale') : text('LogDashboard.Error')}
          action={
            <Button onClick={() => setRevision((v) => v + 1)}>{ui('Button.TryAgain')}</Button>
          }
        />
      )}
      {snapshot ? (
        <Report snapshot={snapshot} apps={apps} />
      ) : (
        loading && (
          <div className={styles.blank}>
            <Spin />
          </div>
        )
      )}
    </section>
  )
}
