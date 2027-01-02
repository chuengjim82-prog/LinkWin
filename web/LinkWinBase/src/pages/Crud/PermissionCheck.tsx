import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useState } from 'react'
import { Alert, Button, Drawer, Empty, Input, Select, Spin, Tag } from 'antd'
import { SafetyCertificateOutlined, SearchOutlined } from '@ant-design/icons'
import type { PermissionReport } from '@/types/Auth/PermissionCheck'
import { checkPermissions } from '@/api/Auth/PermissionCheck'
import styles from './PermissionCheck.module.css'

export default function PermissionCheck() {
  const {
    reference: { text }
  } = useLanguage()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button icon={<SafetyCertificateOutlined />} onClick={() => setOpen(true)}>
        {text('CrudInfo.Check')}
      </Button>
      {open && <ReportDrawer close={() => setOpen(false)} />}
    </>
  )
}

function ReportDrawer({ close }: { close: () => void }) {
  const {
    reference: { text },
    ui,
    rtl
  } = useLanguage()
  const checks = {
    unavailable: [text('CrudInfo.Check_unavailable'), text('CrudInfo.Help_unavailable')],
    duplicate: [text('CrudInfo.Check_duplicate'), text('CrudInfo.Help_duplicate')],
    orphan: [text('CrudInfo.Check_orphan'), text('CrudInfo.Help_orphan')],
    stale: [text('CrudInfo.Check_stale'), text('CrudInfo.Help_stale')],
    missing: [text('CrudInfo.Check_missing'), text('CrudInfo.Help_missing')],
    brokenMenu: [text('CrudInfo.Check_brokenMenu'), text('CrudInfo.Help_brokenMenu')],
    menu: [text('CrudInfo.Check_menu'), text('CrudInfo.Help_menu')],
    brokenData: [text('CrudInfo.Check_brokenData'), text('CrudInfo.Help_brokenData')],
    scope: [text('CrudInfo.Check_scope'), text('CrudInfo.Help_scope')],
    brokenRole: [text('CrudInfo.Check_brokenRole'), text('CrudInfo.Help_brokenRole')],
    emptyRole: [text('CrudInfo.Check_emptyRole'), text('CrudInfo.Help_emptyRole')]
  } as const

  const names = new Map([
    ['BASE', text('CrudInfo.CheckBase')],
    ['BZSS', text('CrudInfo.CheckBzss')],
    ['FMIS', text('CrudInfo.CheckFinance')],
    ['FINS', text('CrudInfo.CheckFinance')],
    ['—', text('CrudInfo.CheckUnknown')]
  ])
  function appName(code: string) {
    return names.get(code) ?? code
  }

  const [report, setReport] = useState<PermissionReport>()
  const [error, setError] = useState(false)
  const [version, setVersion] = useState(0)
  const [app, setApp] = useState('')
  const [kind, setKind] = useState('')
  const [query, setQuery] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    checkPermissions(controller.signal)
      .then((r) => {
        if (!controller.signal.aborted) setReport(r)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true)
      })
    return () => controller.abort()
  }, [version])
  const pending = !report && !error
  const apps = [...new Set([...(report?.apps ?? []), ...(report?.issues.map((i) => i.app) ?? [])])]
  const scoped = (report?.issues ?? []).filter((i) => !app || i.app === app)
  const word = query.trim().toLowerCase()
  const groups = Object.entries(checks).flatMap(([key, [title, help]]) => {
    const rows = scoped.filter(
      (i) =>
        i.kind === key &&
        [i.app, appName(i.app), title, i.target].some((t) => t.toLowerCase().includes(word))
    )
    return rows.length ? [{ key, title, help, rows }] : []
  })
  const visible = groups.filter((g) => !kind || kind === g.key)
  const incomplete = scoped.some((i) => i.kind === 'unavailable')
  return (
    <Drawer
      open
      title={text('CrudInfo.Check')}
      size={720}
      placement={rtl ? 'left' : 'right'}
      onClose={close}
      extra={
        <Button
          loading={pending}
          onClick={() => {
            setReport(undefined)
            setError(false)
            setVersion((v) => v + 1)
          }}
        >
          {text('CrudInfo.CheckAgain')}
        </Button>
      }
    >
      {pending && <Spin description={text('CrudInfo.Checking')} />}
      {error && <Alert type="error" showIcon title={text('CrudInfo.CheckFailed')} />}
      {report && (
        <>
          <div className={styles.filters}>
            <Select
              aria-label={text('CrudInfo.CheckFilter')}
              value={app}
              onChange={(v) => {
                setApp(v)
                setKind('')
              }}
              options={[
                { label: ui('Form.AllApps'), value: '' },
                ...apps.map((code) => ({ value: code, label: appName(code) }))
              ]}
            />
            <Select
              aria-label={text('CrudInfo.CheckType')}
              value={kind}
              onChange={setKind}
              options={[
                { label: text('CrudInfo.CheckTypes'), value: '' },
                ...groups.map((g) => ({
                  value: g.key,
                  label: g.title + ' (' + g.rows.length + ')'
                }))
              ]}
            />
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder={text('CrudInfo.CheckSearch')}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setKind('')
              }}
            />
          </div>
          <p className={styles.note}>{text('CrudInfo.CheckNote')}</p>
          {incomplete && (
            <Alert
              type="warning"
              showIcon
              title={
                text('CrudInfo.CheckIncomplete') +
                ' · ' +
                scoped
                  .filter((i) => i.kind === 'unavailable')
                  .map((i) => i.target)
                  .join(rtl ? '، ' : ' · ')
              }
            />
          )}
          {!visible.length && (
            <Empty
              description={kind || word ? text('CrudInfo.CheckEmpty') : text('CrudInfo.CheckClean')}
            />
          )}
          {visible.map(({ key, title, help, rows }) => (
            <section key={key} className={styles.group}>
              <h3>
                {title}（{rows.length}）
              </h3>
              <p className={styles.note}>{help}</p>
              {rows.map((i, index) => (
                <div className={styles.item} key={index}>
                  <Tag>{appName(i.app)}</Tag>
                  <code dir="auto">{i.target}</code>
                </div>
              ))}
            </section>
          ))}
        </>
      )}
    </Drawer>
  )
}
