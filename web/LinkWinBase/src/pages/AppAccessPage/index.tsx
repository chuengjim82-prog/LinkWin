import useLanguage from '@shared/i18n/useLanguage'
import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button, Checkbox, Modal, Select, Input, message } from 'antd'
import { usePageTitle } from '@/branding'
import DataList from '@shared/components/DataList'
import { managedApps, members, setGrant } from '@/api/access'
import type { Member, ManagedApp } from '@/types/access'
import { columns } from './DesktopTable'
import { card } from './MobileCards'
import styles from './index.module.css'

export default function AppAccessPage() {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  usePageTitle(text('AppsUser.Title'))
  const [params] = useSearchParams()
  const [id, setId] = useState(Number(params.get('app')))
  const [rows, setRows] = useState<Member[]>([])
  const [apps, setApps] = useState<ManagedApp[]>([])
  const [loaded, setLoaded] = useState<number>()
  const [version, setVersion] = useState(0)
  const [failed, setFailed] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(20)
  const [edit, setEdit] = useState<Member>()
  const [saving, setSaving] = useState(false)
  const pending = useRef(false)
  const app = apps.find((a) => a.id === id) ?? apps[0]
  useEffect(() => {
    const req = new AbortController()
    managedApps(req.signal)
      .then(async (list) => {
        const selected = list.find((a) => a.id === id) ?? list[0]
        if (!selected) throw Error()
        const data = await members(selected.id, req.signal)
        if (req.signal.aborted) return
        setApps(list)
        setRows(data)
        setLoaded(selected.id)
        setFailed(false)
      })
      .catch(() => {
        if (!req.signal.aborted) setFailed(true)
      })
    return () => req.abort()
  }, [id, version])
  function reload() {
    setFailed(false)
    setLoaded(undefined)
    setVersion((v) => v + 1)
  }
  async function save() {
    if (!edit || !app || pending.current) return
    if (edit.granted && edit.begDate && edit.endDate && edit.endDate < edit.begDate) {
      message.warning(text('AppsUser.InvalidDates'))
      return
    }
    pending.current = true
    setSaving(true)
    try {
      await setGrant(app.id, edit.id, {
        granted: edit.granted,
        isAdmin: edit.granted && edit.isAdmin,
        begDate: edit.begDate,
        endDate: edit.endDate
      })
      setEdit(undefined)
      reload()
      message.success(text('AppsUser.Saved'))
    } catch {
      /* 请求层统一提示 */
    } finally {
      pending.current = false
      setSaving(false)
    }
  }
  const filtered = rows.filter((r) =>
    (r.userName + ' ' + r.nickName).toLowerCase().includes(keyword.toLowerCase())
  )
  const ready = !!app && loaded === app.id && !failed
  return (
    <section className={styles.page} aria-label={text('AppsUser.Manage')}>
      <div className={styles.header}>
        <strong>{text('AppsUser.Title')}</strong>
        <Select<number>
          aria-label={text('AppsUser.Application')}
          value={app?.id ?? null}
          options={apps.map((a) => ({ value: a.id, label: a.name }))}
          onChange={(next) => {
            setLoaded(undefined)
            setId(next)
            setPage(1)
            setFailed(false)
          }}
        />
        <span>{text('AppsUser.Policy')}</span>
      </div>
      <DataList<Member>
        columns={columns(text)}
        cardContent={(row, actions) => card(row, actions, text)}
        dataSource={ready ? filtered.slice((page - 1) * size, page * size) : []}
        loading={!failed && !ready}
        error={failed ? text('AppsUser.LoadFailed') : ''}
        retry={reload}
        onSearch={(k) => {
          setPage(1)
          setKeyword(k)
        }}
        searchLabel={text('AppsUser.Search')}
        actions={(row) => (
          <Button
            size="small"
            disabled={!row.editable || !ready}
            onClick={() =>
              setEdit({
                ...row,
                begDate: row.begDate?.slice(0, 10) || null,
                endDate: row.endDate?.slice(0, 10) || null,
                granted: true
              })
            }
          >
            {text(row.granted ? 'AppsUser.Edit' : 'AppsUser.Grant')}
          </Button>
        )}
        page={{
          current: page,
          size,
          total: filtered.length,
          onChange: (p, s) => {
            setPage(p)
            setSize(s)
          }
        }}
      />
      {edit && (
        <Modal
          centered
          open
          title={app?.name + ' · ' + edit.userName}
          okText={ui('Button.Confirm')}
          cancelText={ui('Button.Cancel')}
          confirmLoading={saving}
          onCancel={() => {
            if (!saving) setEdit(undefined)
          }}
          onOk={() => void save()}
        >
          <div className={styles.fields}>
            <Checkbox
              checked={edit.granted}
              onChange={(e) => setEdit({ ...edit, granted: e.target.checked })}
            >
              {text('AppsUser.Allow')}
            </Checkbox>
            {app?.canDelegate && (
              <Checkbox
                disabled={!edit.granted}
                checked={edit.isAdmin}
                onChange={(e) => setEdit({ ...edit, isAdmin: e.target.checked })}
              >
                {text('AppsUser.Admin')}
              </Checkbox>
            )}
            <label>
              {ui('Form.StartDate')}
              <Input
                disabled={!edit.granted}
                type="date"
                value={edit.begDate ?? ''}
                onChange={(e) => setEdit({ ...edit, begDate: e.target.value || null })}
              />
            </label>
            <label>
              {ui('Form.EndDate')}
              <Input
                disabled={!edit.granted}
                type="date"
                value={edit.endDate ?? ''}
                onChange={(e) => setEdit({ ...edit, endDate: e.target.value || null })}
              />
            </label>
            {!edit.granted && <strong>{text('AppsUser.Revoke')}</strong>}
          </div>
        </Modal>
      )}
    </section>
  )
}
