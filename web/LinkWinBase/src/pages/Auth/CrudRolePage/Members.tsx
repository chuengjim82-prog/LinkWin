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
          {readOnly
            ? '成员及有效期由「应用授权」中的「应用管理员」自动同步。'
            : '添加角色不会开通应用访问权限。起止日期包含当天，留空表示不限。'}
        </div>
      )}
      {!readOnly && (
        <div className={styles.picker}>
          <Select
            mode="multiple"
            maxTagCount="responsive"
            optionFilterProp="label"
            placeholder="按账号或姓名选择成员"
            value={users}
            onChange={setUsers}
            options={data.users
              .filter((u) => u.enabled && !existing.has(u.id))
              .map((u) => ({ value: u.id, label: u.label }))}
          />
          <Button onClick={add} disabled={!users.length}>
            添加成员
          </Button>
        </div>
      )}
      {!members.length && <Empty description="尚未添加成员" />}
      {members.map((m) => {
        const user = accounts.get(m.userId)
        const invalid = m.begDate && m.endDate && dayjs(m.begDate).isAfter(dayjs(m.endDate), 'day')
        const today = dayjs()
        return (
          <div className={styles.member} key={m.userId}>
            <div className={styles.row}>
              <strong>{user?.label ?? '用户 #' + m.userId}</strong>
              {!readOnly && (
                <Button
                  danger
                  type="link"
                  onClick={() => onChange(members.filter((x) => x.userId !== m.userId))}
                >
                  移除
                </Button>
              )}
            </div>
            <Space wrap>
              {(['begDate', 'endDate'] as const).map((k) => (
                <DatePicker
                  key={k}
                  disabled={readOnly || !user?.enabled}
                  value={m[k] ? dayjs(m[k]) : null}
                  placeholder={k === 'begDate' ? '开始日期' : '结束日期'}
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
                <Tag>账号不可用</Tag>
              ) : invalid ? (
                <Tag color="red">有效期错误</Tag>
              ) : m.endDate && today.isAfter(dayjs(m.endDate), 'day') ? (
                <Tag>已过期</Tag>
              ) : m.begDate && today.isBefore(dayjs(m.begDate), 'day') ? (
                <Tag>未生效</Tag>
              ) : (
                <Tag color="green">有效期内</Tag>
              )}
            </Space>
          </div>
        )
      })}
    </>
  )
}
