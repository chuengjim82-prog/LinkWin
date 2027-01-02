import useLanguage, { getLanguage } from '@shared/i18n/useLanguage'
import { useEffect, useState } from 'react'
import { Alert, Button, Drawer, Modal, Space, Spin, Tabs, message } from 'antd'
import type { CrudRoleDto } from '@/types/Auth/CrudRole'
import type { RoleGrants, Member } from '@/types/Auth/CrudGrant'
import { loadGrants, saveGrants } from '@/api/Auth/CrudGrant'
import { useApp } from '@/store/AppContext'
import { useFunctionAccess } from '@shared/useFunctionAccess'
import Members from './Members'
import FeatureTree from './FeatureTree'
import { changes } from './grants'
import styles from './index.module.css'

export default function GrantDrawer({
  role,
  initialTab,
  onClose
}: {
  role: CrudRoleDto
  initialTab: 'features' | 'members'
  onClose: () => void
}) {
  const {
    reference: { text },
    ui
  } = useLanguage()

  const { isCurrentSession, refreshMenus } = useApp()
  const can = useFunctionAccess()
  const [data, setData] = useState<RoleGrants>()
  const [checked, setChecked] = useState(new Set<number>())
  const [members, setMembers] = useState<Member[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [version, setVersion] = useState(0)
  const [review, setReview] = useState(false)
  const [modal, holder] = Modal.useModal()
  useEffect(() => {
    const controller = new AbortController()
    loadGrants(role.id, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return
        setData(result)
        setChecked(new Set(result.selected))
        setMembers(result.members)
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted)
          setError(e instanceof Error ? e.message : getLanguage().ui('Message.LoadFailed'))
      })
    return () => controller.abort()
  }, [role.id, version])
  const delta = data ? changes(data, checked, members) : undefined
  const dirty = Boolean(
    delta &&
    (delta.add.length || delta.remove.length || delta.members.length || delta.removeUsers.length)
  )
  const invalid = members.some(
    (m) => m.begDate && m.endDate && m.begDate.slice(0, 10) > m.endDate.slice(0, 10)
  )
  const feature = (id: number) => data?.features.find((f) => f.id === id)?.name ?? '#' + id
  const account = (id: number) => data?.users.find((u) => u.id === id)?.label ?? '#' + id
  function discard(action: () => void) {
    if (busy) return
    if (!dirty) return action()
    modal.confirm({
      title: text('CrudRole.DiscardAsk'),
      okText: text('CrudRole.Discard'),
      cancelText: text('CrudRole.Continue'),
      onOk: action
    })
  }
  async function save() {
    if (
      data?.readOnlyReason ||
      !can('grant') ||
      !delta ||
      !dirty ||
      busy ||
      invalid ||
      !isCurrentSession()
    )
      return
    setBusy(true)
    try {
      const count = await saveGrants(role.id, delta)
      if (!isCurrentSession()) return
      message.success(text('CrudRole.Saved', { count }))
      refreshMenus()
      onClose()
    } catch (e) {
      setReview(false)
      setError(e instanceof Error ? e.message : ui('Message.SaveFailed'))
    } finally {
      setBusy(false)
    }
  }
  const footer = (
    <div className={styles.row}>
      <span>
        {delta
          ? text('CrudRole.Summary', {
              added: delta.add.length,
              removed: delta.remove.length,
              members: delta.members.length + delta.removeUsers.length
            })
          : ''}
      </span>
      <Space>
        <Button disabled={busy} onClick={() => discard(onClose)}>
          {ui('Button.Cancel')}
        </Button>
        <Button
          type="primary"
          disabled={!!data?.readOnlyReason || !can('grant') || !dirty || invalid || busy}
          onClick={() => setReview(true)}
        >
          {text('RolePermission.Review')}
        </Button>
      </Space>
    </div>
  )
  return (
    <Drawer
      open
      size={760}
      classNames={{ body: styles.drawerBody ?? '' }}
      title={text('CrudRole.Authorization') + ' · ' + role.roleName}
      onClose={() => discard(onClose)}
      footer={footer}
      extra={
        <Button
          disabled={busy}
          onClick={() =>
            discard(() => {
              setData(undefined)
              setError('')
              setVersion((v) => v + 1)
            })
          }
        >
          {ui('Button.Reload')}
        </Button>
      }
    >
      {holder}
      {data?.readOnlyReason && <Alert type="info" title={data.readOnlyReason} />}
      {error && <Alert type="error" message={error} />}
      {!data && !error && <Spin />}
      {data && (
        <>
          {!data.isActived && <Alert type="warning" message={text('CrudRole.Inactive')} />}
          {invalid && <Alert type="error" message={text('CrudRole.InvalidDates')} />}
          <Tabs
            className={styles.grantTabs ?? ''}
            defaultActiveKey={initialTab}
            items={[
              {
                key: 'features',
                label: text('CrudRole.Functions', {
                  granted: checked.size,
                  total: data.features.length
                }),
                children: <FeatureTree data={data} checked={checked} onChange={setChecked} />
              },
              {
                key: 'members',
                label: text('RolePermission.Members') + ' (' + members.length + ')',
                children: (
                  <Members
                    data={data}
                    members={members}
                    onChange={setMembers}
                    readOnly={
                      !!data.readOnlyReason || role.roleCode?.toLowerCase() === 'system.admin'
                    }
                  />
                )
              }
            ]}
          />
        </>
      )}
      <Modal
        title={text('CrudRole.Confirm') + ' · ' + role.roleName}
        open={review}
        onCancel={() => {
          if (!busy) setReview(false)
        }}
        confirmLoading={busy}
        onOk={() => {
          void save()
        }}
        okText={text('RolePermission.Confirm')}
        cancelText={text('RolePermission.Back')}
      >
        <div className={styles.review}>
          {delta?.add.map((id) => (
            <div key={id}>
              {text('CrudRole.Add')} · {feature(id)}
            </div>
          ))}
          {delta?.remove.map((id) => (
            <div className={styles.warning} key={id}>
              {text('CrudRole.Remove')} · {feature(id)}
            </div>
          ))}
          {delta?.members.map((m) => (
            <div key={'member-' + m.userId}>
              {data?.members.some((x) => x.userId === m.userId)
                ? text('CrudRole.UpdatePeriod')
                : text('RolePermission.AddMember')}{' '}
              · {account(m.userId)} ·{' '}
              {text('RolePermission.Period', {
                start: m.begDate?.slice(0, 10) || text('RolePermission.Unlimited'),
                end: m.endDate?.slice(0, 10) || text('RolePermission.Unlimited')
              })}
            </div>
          ))}
          {delta?.removeUsers.map((id) => (
            <div className={styles.warning} key={'remove-' + id}>
              {text('CrudRole.RemoveMember')} · {account(id)}
            </div>
          ))}
        </div>
      </Modal>
    </Drawer>
  )
}
