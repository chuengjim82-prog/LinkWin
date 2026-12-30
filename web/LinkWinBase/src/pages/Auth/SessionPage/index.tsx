import { utcInstant } from '@shared/timeZone'
import { useFunctionAccess } from '@shared/useFunctionAccess'
import useLanguage from '@shared/i18n/useLanguage'
import { usePageSize } from '@shared/hooks/useListPreferences'
import { useEffect, useState } from 'react'
import { Button, Popconfirm, message } from 'antd'
import DataList from '@shared/components/DataList'
import { usePageTitle } from '@/branding'
import { disconnect, sessions } from '@/api/Auth/Access'
import type { SessionRow } from '@/types/Auth/Access'
import { columns } from './DesktopTable'
import { card } from './MobileCards'
import styles from './index.module.css'
export default function SessionPage() {
  const can = useFunctionAccess()
  const {
    ui,
    base,
    timeZone,
    reference: { text }
  } = useLanguage()
  usePageTitle(text('Session.Title'))
  const formatter = new Intl.DateTimeFormat(base === 'ar' ? 'ar' : base === 'en' ? 'en' : 'zh-CN', {
    timeZone,
    dateStyle: 'short',
    timeStyle: 'medium',
    calendar: 'gregory'
  })
  const time = (value: string) => formatter.format(utcInstant(value))
  const [rows, setRows] = useState<SessionRow[]>([])
  const [keyword, setKeyword] = useState('')
  const [revision, setRevision] = useState(0)
  const [busy, setBusy] = useState(true)
  const [failed, setFailed] = useState(false)
  const [page, setPage] = useState(1)
  const [size, setSize] = usePageSize('/auth/session')
  useEffect(() => {
    const req = new AbortController()
    sessions(req.signal)
      .then((data) => {
        if (!req.signal.aborted) {
          setRows(data)
          setFailed(false)
        }
      })
      .catch(() => {
        if (!req.signal.aborted) setFailed(true)
      })
      .finally(() => {
        if (!req.signal.aborted) setBusy(false)
      })
    return () => req.abort()
  }, [revision])
  function refresh() {
    setBusy(true)
    setRevision((n) => n + 1)
  }
  async function revoke(row: SessionRow) {
    setBusy(true)
    try {
      await disconnect(row.id)
      message.success(text('Session.Ended'))
      refresh()
    } catch {
      setBusy(false)
    }
  }
  const list = rows.filter((r) =>
    (r.userName + ' ' + r.nickName).toLowerCase().includes(keyword.toLowerCase())
  )
  const actual = Math.min(page, Math.max(1, Math.ceil(list.length / size)))
  return (
    <section className={styles.page} aria-label={text('Session.Title')}>
      <div className={styles.bar}>
        <strong>
          {text('Session.Title')} · {text('Session.Active', { count: rows.length })}
        </strong>
        <Button onClick={refresh} disabled={busy}>
          {ui('Button.Refresh')}
        </Button>
      </div>
      <DataList<SessionRow>
        resourceKey="/auth/session"
        columns={columns(text, time)}
        cardContent={(row, actions) => card(row, actions, text, time)}
        dataSource={list.slice((actual - 1) * size, actual * size)}
        loading={busy}
        error={failed ? text('Session.LoadFailed') : ''}
        retry={refresh}
        onSearch={(k, source) => {
          if (source === 'manual') refresh()
          setKeyword(k)
          setPage(1)
        }}
        searchLabel={text('Session.Search')}
        actionWidth={base === 'zh' ? 112 : 154}
        actions={(row) =>
          row.current ? (
            <span>{text('Session.Current')}</span>
          ) : (
            <Popconfirm
              title={text('Session.Confirm', { name: row.userName })}
              okText={ui('Button.Confirm')}
              cancelText={ui('Button.Cancel')}
              onConfirm={() => void revoke(row)}
            >
              <Button danger size="small" disabled={busy || !can('disconnect')}>
                {text('Session.End')}
              </Button>
            </Popconfirm>
          )
        }
        page={{
          current: actual,
          size,
          total: list.length,
          onChange: (p, s) => {
            setPage(p)
            setSize(s)
          }
        }}
      />
    </section>
  )
}
