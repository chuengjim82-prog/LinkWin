import useLanguage from '@shared/i18n/useLanguage'
import { Button, DatePicker, Empty, Select, Space, Tag } from 'antd'
import dayjs from 'dayjs'
import { useState } from 'react'
import type { Member, RoleGrants } from '@/types/Auth/CrudGrant'

import styles from './index.module.css'

interface Props {
  readOnly: boolean
  data: RoleGrants
  members: Member[]
  onChange: (members: Member[]) => void
}
export default function Members({ data, members, onChange, readOnly }: Props) {
  const {
    reference: { text }
  } = useLanguage()

  const [users, setUsers] = useState<number[]>([])
  const existing = new Set(members.map((m) => m.userId))
  const accounts = new Map(data.users.map((u) => [u.id, u]))
  function add() {
    onChange([...users.map((userId) => ({ userId, begDate: null, endDate: null })), ...members])
    setUsers([])
  }
  return (
    <>
      {!data.readOnlyReason && (
        <div className={styles.hint}>
          {readOnly ? text('CrudRole.Auto') : text('CrudRole.MemberHelp')}
        </div>
      )}
      {!readOnly && (
        <div className={styles.picker}>
          <Select
            mode="multiple"
            maxTagCount="responsive"
            optionFilterProp="label"
            placeholder={text('CrudRole.SelectMember')}
            value={users}
            onChange={setUsers}
            options={data.users
              .filter((u) => u.enabled && !existing.has(u.id))
              .map((u) => ({ value: u.id, label: u.label }))}
          />
          <Button onClick={add} disabled={!users.length}>
            {text('RolePermission.AddMember')}
          </Button>
        </div>
      )}
      {!members.length && <Empty description={text('CrudRole.NoMembers')} />}
      {members.map((m) => {
        const user = accounts.get(m.userId)
        const invalid = m.begDate && m.endDate && dayjs(m.begDate).isAfter(dayjs(m.endDate), 'day')
        const today = dayjs()
        return (
          <div className={styles.member} key={m.userId}>
            <div className={styles.row}>
              <strong>{user?.label ?? text('CrudRole.User', { id: m.userId })}</strong>
              {!readOnly && (
                <Button
                  danger
                  type="link"
                  onClick={() => onChange(members.filter((x) => x.userId !== m.userId))}
                >
                  {text('RolePermission.Remove')}
                </Button>
              )}
            </div>
            <Space wrap>
              {(['begDate', 'endDate'] as const).map((k) => (
                <DatePicker
                  key={k}
                  disabled={readOnly || !user?.enabled}
                  value={m[k] ? dayjs(m[k]) : null}
                  placeholder={
                    k === 'begDate' ? text('RolePermission.Start') : text('RolePermission.End')
                  }
                  onChange={(date) =>
                    onChange(
                      members.map((x) =>
                        x.userId === m.userId
                          ? { ...x, [k]: date?.format('YYYY-MM-DD') ?? null }
                          : x
                      )
                    )
                  }
                />
              ))}
              {!user?.enabled ? (
                <Tag>{text('CrudRole.Unavailable')}</Tag>
              ) : invalid ? (
                <Tag color="red">{text('CrudRole.Invalid')}</Tag>
              ) : m.endDate && today.isAfter(dayjs(m.endDate), 'day') ? (
                <Tag>{text('RolePermission.Expired')}</Tag>
              ) : m.begDate && today.isBefore(dayjs(m.begDate), 'day') ? (
                <Tag>{text('RolePermission.Pending')}</Tag>
              ) : (
                <Tag color="green">{text('CrudRole.Valid')}</Tag>
              )}
            </Space>
          </div>
        )
      })}
    </>
  )
}
