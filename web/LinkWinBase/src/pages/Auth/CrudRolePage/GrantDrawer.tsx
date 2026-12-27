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
        if (!controller.signal.aborted) setError(e instanceof Error ? e.message : '加载失败')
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
      title: '放弃尚未保存的授权变更？',
      okText: '放弃变更',
      cancelText: '继续编辑',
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
      message.success('已保存 ' + count + ' 项变更')
      refreshMenus()
      onClose()
    } catch (e) {
      setReview(false)
      setError(e instanceof Error ? e.message : '保存失败')
    } finally {
      setBusy(false)
    }
  }
  const footer = (
    <div className={styles.row}>
      <span>
        {delta
          ? '新增功能 ' +
            delta.add.length +
            ' · 撤销 ' +
            delta.remove.length +
            ' · 成员变更 ' +
            (delta.members.length + delta.removeUsers.length)
          : ''}
      </span>
      <Space>
        <Button disabled={busy} onClick={() => discard(onClose)}>
          取消
        </Button>
        <Button
          type="primary"
          disabled={!!data?.readOnlyReason || !can('grant') || !dirty || invalid || busy}
          onClick={() => setReview(true)}
        >
          核对并保存
        </Button>
      </Space>
    </div>
  )
  return (
    <Drawer
      open
      size={760}
      classNames={{ body: styles.drawerBody ?? '' }}
      title={'角色授权 · ' + role.roleName}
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
          重新加载
        </Button>
      }
    >
      {holder}
      {data?.readOnlyReason && <Alert type="info" title={data.readOnlyReason} />}
      {error && <Alert type="error" message={error} />}
      {!data && !error && <Spin />}
      {data && (
        <>
          {!data.isActived && (
            <Alert type="warning" message="角色已停用，保存的配置将在启用后生效" />
          )}
          {invalid && <Alert type="error" message="成员结束日期不能早于开始日期" />}
          <Tabs
            className={styles.grantTabs ?? ''}
            defaultActiveKey={initialTab}
            items={[
              {
                key: 'features',
                label: `功能权限（${checked.size}/${data.features.length}）`,
                children: <FeatureTree data={data} checked={checked} onChange={setChecked} />
              },
              {
                key: 'members',
                label: '角色成员 (' + members.length + ')',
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
        title={'确认授权变更 · ' + role.roleName}
        open={review}
        onCancel={() => {
          if (!busy) setReview(false)
        }}
        confirmLoading={busy}
        onOk={() => {
          void save()
        }}
        okText="确认保存"
        cancelText="返回编辑"
      >
        <div className={styles.review}>
          {delta?.add.map((id) => (
            <div key={id}>新增功能 · {feature(id)}</div>
          ))}
          {delta?.remove.map((id) => (
            <div className={styles.warning} key={id}>
              撤销功能 · {feature(id)}
            </div>
          ))}
          {delta?.members.map((m) => (
            <div key={'member-' + m.userId}>
              {data?.members.some((x) => x.userId === m.userId) ? '更新有效期' : '添加成员'} ·{' '}
              {account(m.userId)} · {m.begDate?.slice(0, 10) || '不限'} 至{' '}
              {m.endDate?.slice(0, 10) || '不限'}
            </div>
          ))}
          {delta?.removeUsers.map((id) => (
            <div className={styles.warning} key={'remove-' + id}>
              移除成员 · {account(id)}
            </div>
          ))}
        </div>
      </Modal>
    </Drawer>
  )
}
