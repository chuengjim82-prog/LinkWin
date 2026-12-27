import PageDrawer from '@shared/components/PageDrawer'
import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useState } from 'react'
import { Alert, Button, Empty, Input, Select, Space, Spin, Tabs, Tag } from 'antd'
import { ReloadOutlined } from '@ant-design/icons'
import type { UserDto } from '@/types/Auth/User'
import type { Menu, PermissionReport } from '@/types/Auth/Permission'
import { inspectPermissions } from '@/api/Auth/Permission'
import styles from './PermissionDrawer.module.css'

const scopes = [
  '',
  '本人',
  '本部门',
  '本部门及下级',
  '本公司',
  '指定公司',
  '指定部门',
  '指定员工',
  '全部数据'
]
const actions = new Map([
  ['query', '查询'],
  ['create', '新增'],
  ['edit', '编辑'],
  ['update', '编辑'],
  ['delete', '删除']
])
function Menus({ nodes }: { nodes: Menu[] }) {
  return (
    <ul className={styles.tree}>
      {nodes.map((n) => (
        <li key={n.id}>
          <strong>{n.menuName}</strong> <span>{n.menuUrl}</span>
          {n.deniedActions.length > 0 && (
            <div>受限操作 · {n.deniedActions.map((a) => actions.get(a) ?? a).join('、')}</div>
          )}
          {n.children.length > 0 && <Menus nodes={n.children} />}
        </li>
      ))}
    </ul>
  )
}

function Features({ data }: { data: PermissionReport }) {
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const features = data.features.filter(
    (f) =>
      (filter === 'all' || f.granted === (filter === 'allowed')) &&
      [
        f.name,
        f.code,
        f.resourceCode,
        ...f.sources.map((s) => s.code),
        ...f.routes.map((r) => r.path)
      ].some((s) => s?.toLowerCase().includes(query.trim().toLowerCase()))
  )
  return (
    <>
      <Space wrap>
        <Input
          allowClear
          placeholder="功能、角色或接口路径"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Select
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: '全部功能' },
            { value: 'allowed', label: '已授权' },
            { value: 'denied', label: '未授权' }
          ]}
        />
        共 {features.length} 项
      </Space>
      {features.map((f) => (
        <details className={styles.row} key={f.code}>
          <summary>
            <Tag color={f.granted ? 'green' : 'default'}>{f.granted ? '已授权' : '未授权'}</Tag>
            {f.name} <code>{f.code}</code>
          </summary>
          <div>
            授权来源 ·{' '}
            {f.sources.map((s) => s.code + '（' + s.status + '）').join('、') ||
              (f.granted ? '系统管理员' : '没有关联角色')}
          </div>
          {f.resourceCode && <div>关联资源 · {f.resourceCode}</div>}
          {f.routes.length === 0 && <div>未直接绑定接口</div>}
          {f.routes.map((r, i) => (
            <div key={i}>
              <Tag color={r.allowed ? 'green' : 'red'}>{r.allowed ? '通过' : '拒绝'}</Tag>
              <code>
                {r.method} {r.path}
              </code>{' '}
              · {actions.get(r.action) ?? r.action}
            </div>
          ))}
        </details>
      ))}
      {!features.length && <Empty description="没有匹配的功能" />}
    </>
  )
}

function Roles({ data }: { data: PermissionReport }) {
  return (
    <>
      {data.roles.map((r, i) => (
        <section className={styles.row} key={i}>
          <Tag>{r.data ? '数据角色' : '功能角色'}</Tag>
          <strong>{r.name}</strong> <code>{r.code}</code>
          <div>
            <Tag color={r.status === '生效中' ? 'green' : 'orange'}>{r.status}</Tag>
            {r.start?.slice(0, 10) || '不限'} 至 {r.end?.slice(0, 10) || '不限'}
          </div>
          {r.data && !r.rules.length && <div>未配置范围规则</div>}
          {r.rules.map((rule, k) => (
            <div key={k}>
              {rule.resource} · {scopes[rule.scope] ?? '未知范围'}
              {rule.target
                ? ' #' + rule.target
                : rule.scope >= 5 && rule.scope <= 7
                  ? '（无有效明细）'
                  : ''}
              {rule.children && '（含下级）'}
              {!rule.enabled && ' · 规则停用'}
            </div>
          ))}
        </section>
      ))}
      {!data.roles.length && <Empty description="没有分配角色" />}
    </>
  )
}

function Report({ data }: { data: PermissionReport }) {
  const app = data.apps.find((a) => a.id === data.selected)
  if (!app) return <Empty description="没有可访问的应用，请在上方选择应用排查" />
  if (!data.local)
    return (
      <>
        <Alert
          type="warning"
          message={app.allowed ? '外部应用仅显示授权配置' : '当前应用不可访问 · ' + app.status}
          description="以下为角色配置，不代表当前可用权限。"
        />
        <Roles data={data} />
      </>
    )
  return (
    <>
      <Alert
        type="info"
        message={app.name + ' · ' + app.status}
        description="接口检查显示功能授权结果。实际请求还需满足数据范围和业务条件。"
      />
      <Tabs
        items={[
          {
            key: 'menu',
            label: '可见菜单',
            children: data.menus.length ? (
              <Menus nodes={data.menus} />
            ) : (
              <Empty description="没有可见菜单" />
            )
          },
          {
            key: 'features',
            label:
              '功能权限 (' +
              data.features.filter((f) => f.granted).length +
              '/' +
              data.features.length +
              ')',
            children: <Features data={data} />
          },
          { key: 'roles', label: '角色与有效期', children: <Roles data={data} /> },
          {
            key: 'scope',
            label: '数据范围',
            children: (
              <>
                {data.scopes.map((s) => (
                  <section key={s.code} className={styles.row}>
                    <strong>{s.name}</strong> <code>{s.code}</code>
                    <div>
                      <Tag color={s.allowed ? 'green' : 'red'}>
                        {s.allowed ? '列表功能通过' : '列表功能拒绝'}
                      </Tag>
                      {s.resourceCode && s.resourceCode + ' · '}
                      {s.reason}
                    </div>
                    {s.labels.length > 0 && (
                      <details>
                        <summary>查看范围明细（{s.labels.length}）</summary>
                        {s.labels.map((l) => (
                          <div key={l}>{l}</div>
                        ))}
                      </details>
                    )}
                  </section>
                ))}
                {!data.scopes.length && <Empty description="暂无已接入的模块" />}
              </>
            )
          }
        ]}
      />
    </>
  )
}

export default function PermissionDrawer({
  user,
  onClose
}: {
  user: UserDto
  onClose: () => void
}) {
  const { ui, rtl, reference } = useLanguage()
  const [app, setApp] = useState<number>()
  const [version, setVersion] = useState(0)
  const [data, setData] = useState<PermissionReport>()
  const [error, setError] = useState('')
  useEffect(() => {
    const request = new AbortController()
    inspectPermissions(user.id, app, request.signal)
      .then((result) => {
        if (!request.signal.aborted) setData(result)
      })
      .catch((e: unknown) => {
        if (!request.signal.aborted) setError(e instanceof Error ? e.message : '查询失败')
      })
    return () => request.abort()
  }, [app, version, user.id])
  function reload(id?: number) {
    setError('')
    setData(undefined)
    setApp(id)
    setVersion((v) => v + 1)
  }
  return (
    <PageDrawer
      placement={rtl ? 'left' : 'right'}
      title={reference.text('User.Inspect') + ' · ' + user.userName + ' · ' + user.nickName}
      size="min(760px, 100vw)"
      open
      onClose={onClose}
      extra={
        <Button icon={<ReloadOutlined />} onClick={() => reload(data?.selected || app)}>
          {ui('Button.Refresh')}
        </Button>
      }
    >
      {error ? (
        <Alert type="error" title={error} />
      ) : !data ? (
        <Spin />
      ) : (
        <>
          <Select
            className={styles.apps ?? ''}
            aria-label="诊断应用"
            placeholder="选择应用"
            value={data.selected || undefined}
            options={data.apps.map((a) => ({
              value: a.id,
              label: a.name + ' · ' + a.code + ' · ' + a.status
            }))}
            onChange={(value) => reload(value)}
          />
          <Report data={data} />
        </>
      )}
    </PageDrawer>
  )
}
