import { useFunctionAccess } from '@shared/useFunctionAccess'
import useLanguage from '@shared/i18n/useLanguage'
import dayjs from 'dayjs'
import { useLayoutEffect, useState, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button, Checkbox, Dropdown, Empty, Modal, Input, Tabs, Tooltip, message } from 'antd'
import GrantDrawer from './GrantDrawer'
import { PlusOutlined, DeleteOutlined, EditOutlined, QuestionOutlined } from '@ant-design/icons'
import useMediaQuery from '@shared/components/useMediaQuery'
import { usePageTitle } from '@/branding'
import DataList from '@shared/components/DataList'
import useLocalPages from '@shared/components/DataList/useLocalPages'
import SearchBar from '@shared/components/SearchBar'
import { setGrant, setGrants } from '@/api/Auth/Access'
import type { Member, ManagedApp, GrantInput } from '@/types/Auth/Access'
import useAppMembers, { type AppMember } from './useAppMembers'
import { columns } from './DesktopTable'
import { card } from './MobileCards'
import crudStyles from '@/pages/Crud/Crud.module.css'
import styles from './index.module.css'

type GrantDraft = GrantInput & { member?: Member; app: ManagedApp }

function grantKey(row: AppMember) {
  return row.app.id + '-' + row.id
}

function groupRevocations(rows: AppMember[]) {
  const groups = new Map<number, AppMember[]>()
  for (const row of rows) {
    const group = groups.get(row.app.id)
    if (group) group.push(row)
    else groups.set(row.app.id, [row])
  }
  return groups
}

export default function AppAccessPage() {
  const can = useFunctionAccess()

  const {
    reference: { text }
  } = useLanguage()
  usePageTitle(text('AppsUser.Title'))
  const touch = useMediaQuery('(hover: none)')
  const mobile = useMediaQuery('(max-width: 767px)')
  const [params] = useSearchParams()
  const [id, setId] = useState(Number(params.get('app')) || 0)
  const all = id === 0
  const [version, setVersion] = useState(0)
  const { apps, rows, ready, failed } = useAppMembers(id, version)
  const canGrant = ready && can('grant')
  const active = all ? undefined : (apps.find((a) => a.id === id) ?? apps[0])
  const multi = all && apps.length > 1
  const [keyword, setKeyword] = useState('')
  const [edit, setEdit] = useState<GrantDraft>()
  const [picked, setPicked] = useState<number[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [revoke, setRevoke] = useState<AppMember[]>([])
  const [saving, setSaving] = useState(false)
  const pending = useRef(false)
  const app = edit?.app
  const groups = groupRevocations(revoke)
  function add(target: ManagedApp) {
    setPicked([])
    setEdit({
      app: target,
      granted: true,
      isAdmin: false,
      begDate: dayjs().format('YYYY-MM-DD'),
      endDate: '9999-12-31'
    })
  }
  const filtered = rows.filter(
    (r) =>
      r.granted && (r.userName + ' ' + r.nickName).toLowerCase().includes(keyword.toLowerCase())
  )
  const viewport = useRef<HTMLDivElement>(null)
  const { page, visible, reload, resetPages } = useLocalPages(
    ready ? filtered : [],
    false,
    () => {
      setSelected([])
      setVersion((v) => v + 1)
    },
    20,
    '/auth/app-access'
  )
  const currentPage = page.current
  useLayoutEffect(() => {
    if (mobile && viewport.current) viewport.current.scrollTop = 0
  }, [mobile, currentPage, keyword, id])
  function closeEditor() {
    if (!saving) setEdit(undefined)
  }
  async function save() {
    if (pending.current || (!edit && !revoke.length)) return
    if (edit?.granted && edit.begDate && edit.endDate && edit.endDate < edit.begDate) {
      message.warning(text('AppsUser.InvalidDates'))
      return
    }
    pending.current = true
    setSaving(true)
    try {
      if (edit?.granted) {
        const input = {
          granted: true,
          isAdmin: edit.isAdmin,
          begDate: edit.begDate,
          endDate: edit.endDate
        }
        if (edit.member) await setGrant(edit.app.id, edit.member.id, input)
        else await setGrants(edit.app.id, picked, input)
      } else {
        const input = {
          granted: false,
          isAdmin: false,
          begDate: null,
          endDate: null
        }
        if (edit?.member) await setGrants(edit.app.id, [edit.member.id], input)
        for (const [appId, accounts] of groups) {
          await setGrants(
            appId,
            accounts.map((row) => row.id),
            input
          )
        }
      }
      setEdit(undefined)
      setRevoke([])
      reload()
      message.success(text('AppsUser.Saved'))
    } catch {
      if (groups.size > 1) {
        setRevoke([])
        reload()
        message.warning(text('AppsUser.Recheck'))
      }
    } finally {
      pending.current = false
      setSaving(false)
    }
  }
  const candidates = rows.filter((r) => r.app.id === app?.id && !r.granted && r.editable)
  const editable = visible.filter((row) => canGrant && row.editable).map(grantKey)
  const checked = editable.filter((uid) => selected.includes(uid)).length
  function toggle(ids: string[], on: boolean) {
    setSelected((prev) =>
      on ? [...new Set([...prev, ...ids])] : prev.filter((uid) => !ids.includes(uid))
    )
  }
  function selectRow(row: AppMember) {
    return (
      <Checkbox
        aria-label={multi ? row.app.name + ' · ' + row.userName : row.userName}
        checked={selected.includes(grantKey(row))}
        disabled={!canGrant || !row.editable}
        onChange={(e) => toggle([grantKey(row)], e.target.checked)}
      />
    )
  }
  const selectLabel = text('AppsUser.SelectPage')
  const selectPage = (
    <Checkbox
      aria-label={selectLabel}
      title={selectLabel}
      disabled={!editable.length}
      checked={checked > 0 && checked === editable.length}
      indeterminate={checked > 0 && checked < editable.length}
      onChange={(e) => toggle(editable, e.target.checked)}
    >
      {mobile ? selectLabel : null}
    </Checkbox>
  )
  const noUsers = text(
    (app ? rows.some((row) => row.app.id === app.id) : rows.length)
      ? 'AppsUser.AllGranted'
      : 'AppsUser.NoUsers'
  )
  return (
    <section className={styles.page} aria-label={text('AppsUser.Manage')}>
      {apps.length > 0 && (
        <Tabs
          className={crudStyles.appTabs ?? ''}
          aria-label={text('AppsUser.Application')}
          activeKey={String(active?.id ?? 0)}
          tabBarExtraContent={
            <Tooltip
              title={text('AppsUser.Policy')}
              trigger={touch ? 'click' : ['hover', 'focus']}
              placement="bottom"
            >
              <Button
                type="text"
                shape="circle"
                className={styles.policyButton ?? ''}
                aria-label={text('AppsUser.PolicyLabel')}
                icon={<QuestionOutlined className={styles.policy} aria-hidden />}
              />
            </Tooltip>
          }
          items={[
            { key: '0', label: text('AppsUser.AllApps') },
            ...apps.map((a) => ({ key: String(a.id), label: a.name }))
          ]}
          onChange={(key) => {
            setSelected([])
            setId(Number(key))
            resetPages()
          }}
        />
      )}
      <DataList<{ id: string; row: AppMember }>
        resourceKey="/auth/app-access"
        filters={
          <div className={styles.tools}>
            <SearchBar
              compact
              label={text('AppsUser.Search')}
              loading={!failed && !ready}
              onSearch={(k, source) => {
                if (source === 'manual') reload()
                setSelected([])
                resetPages()
                setKeyword(k)
              }}
            />
            <div className={styles.buttons}>
              {mobile && selectPage}
              <Button
                danger
                disabled={!canGrant || !selected.length}
                onClick={() =>
                  setRevoke(
                    rows.filter((r) => r.granted && r.editable && selected.includes(grantKey(r)))
                  )
                }
              >
                {text('AppsUser.Batch')}
                {selected.length ? ' (' + selected.length + ')' : ''}
              </Button>
              {multi ? (
                <Dropdown
                  trigger={['click']}
                  disabled={!canGrant}
                  menu={{
                    items: apps.map((a) => ({ key: a.id, label: a.name, onClick: () => add(a) }))
                  }}
                >
                  <Button type="primary" icon={<PlusOutlined aria-hidden />} disabled={!canGrant}>
                    {text('AppsUser.Add')}
                  </Button>
                </Dropdown>
              ) : (
                <Button
                  type="primary"
                  icon={<PlusOutlined aria-hidden />}
                  disabled={!canGrant}
                  onClick={() => {
                    const target = active ?? apps[0]
                    if (target) add(target)
                  }}
                >
                  {text('AppsUser.Add')}
                </Button>
              )}
            </div>
          </div>
        }
        selectionColumn={{
          header: selectPage,
          render: ({ row }) => selectRow(row),
          width: 48
        }}
        columns={[
          { key: 'id', title: 'ID', width: 68, render: ({ row }) => row.id },
          ...columns(text).map((col) => ({
            ...col,
            render: ({ row }: { row: AppMember }) => col.render(row)
          }))
        ]}
        cardClassName={styles.card}
        cardContent={({ row }, actions) =>
          card(row, selectRow(row), actions, text, all ? row.app.name : undefined)
        }
        empty={
          !keyword ? (
            <Empty description={rows.length ? text('AppsUser.Empty') : noUsers} />
          ) : undefined
        }
        dataSource={visible.map((row) => ({ id: grantKey(row), row }))}
        loading={!failed && !ready}
        error={failed ? text('AppsUser.LoadFailed') : ''}
        retry={reload}
        actionWidth={96}
        actions={({ row }) => (
          <>
            <Tooltip title={touch ? null : text('AppsUser.Edit')}>
              <Button
                type="text"
                size="small"
                icon={<EditOutlined aria-hidden />}
                className={styles.editAction ?? ''}
                aria-label={text('AppsUser.Edit')}
                disabled={!canGrant || !row.editable}
                onClick={() =>
                  setEdit({
                    app: row.app,
                    member: row,
                    isAdmin: row.isAdmin,
                    begDate: row.begDate?.slice(0, 10) || null,
                    endDate: row.endDate?.slice(0, 10) || null,
                    granted: true
                  })
                }
              />
            </Tooltip>
            <Tooltip title={touch ? null : text('AppsUser.Remove')}>
              <Button
                type="text"
                danger
                size="small"
                icon={<DeleteOutlined aria-hidden />}
                aria-label={text('AppsUser.Remove')}
                disabled={!canGrant || !row.editable}
                onClick={() => setRevoke([row])}
              />
            </Tooltip>
          </>
        )}
        page={page}
        tableViewportRef={viewport}
      />
      {revoke.length > 0 && (
        <RevokeConfirmModal
          revoke={revoke}
          multiApp={groups.size > 1}
          saving={saving}
          onCancel={() => {
            if (!saving) setRevoke([])
          }}
          onConfirm={() => void save()}
        />
      )}
      {edit && !edit.member && app && (
        <GrantDrawer
          app={app}
          candidates={candidates}
          empty={noUsers}
          value={edit}
          onChange={(input) => setEdit({ ...input, app })}
          picked={picked}
          onPick={setPicked}
          saving={saving}
          onCancel={closeEditor}
          onConfirm={() => void save()}
        />
      )}
      {edit?.member && (
        <EditGrantModal
          edit={edit}
          userName={edit.member.userName}
          setEdit={setEdit}
          saving={saving}
          closeEditor={closeEditor}
          onConfirm={() => void save()}
        />
      )}
    </section>
  )
}

function RevokeConfirmModal({
  revoke,
  multiApp,
  saving,
  onCancel,
  onConfirm
}: {
  revoke: AppMember[]
  multiApp: boolean
  saving: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  return (
    <Modal
      centered
      open
      title={text('AppsUser.Remove')}
      okText={text('AppsUser.Remove')}
      okButtonProps={{ danger: true }}
      confirmLoading={saving}
      cancelText={ui('Button.Cancel')}
      onCancel={onCancel}
      onOk={onConfirm}
    >
      <p>
        {multiApp
          ? text('AppsUser.ConfirmMultiple')
          : text('AppsUser.ConfirmRemove', { app: revoke[0]?.app.name ?? '' })}
      </p>
      <ul className={styles.accounts}>
        {revoke.map((row) => (
          <li key={grantKey(row)}>
            {multiApp && row.app.name + ' · '}
            {row.userName} · {row.nickName}
          </li>
        ))}
      </ul>
    </Modal>
  )
}

function EditGrantModal({
  edit,
  userName,
  setEdit,
  saving,
  closeEditor,
  onConfirm
}: {
  edit: GrantDraft
  userName: string
  setEdit: (value: GrantDraft) => void
  saving: boolean
  closeEditor: () => void
  onConfirm: () => void
}) {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  return (
    <Modal
      centered
      open
      title={edit.app.name + ' · ' + userName}
      okButtonProps={{ danger: !edit.granted }}
      okText={ui('Button.Confirm')}
      cancelText={ui('Button.Cancel')}
      confirmLoading={saving}
      onCancel={closeEditor}
      onOk={onConfirm}
    >
      <div className={styles.fields}>
        <Checkbox
          checked={edit.granted}
          onChange={(e) => setEdit({ ...edit, granted: e.target.checked })}
        >
          {text('AppsUser.Allow')}
        </Checkbox>

        {edit.app.canDelegate && (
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
  )
}
