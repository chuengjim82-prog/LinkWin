import { scopeOptions } from '@/pages/Crud/scopeOptions'
import useLanguage, { getLanguage } from '@shared/i18n/useLanguage'
import PageDrawer from '@shared/components/PageDrawer'
import { useEffect, useState } from 'react'
import { Alert, Button, Empty, Input, Select, Space, Spin, Tabs, Tag } from 'antd'
import { ReloadOutlined } from '@ant-design/icons'
import type { UserDto } from '@/types/Auth/User'
import type { Menu, PermissionReport } from '@/types/Auth/Permission'
import { inspectPermissions } from '@/api/Auth/Permission'
import styles from './PermissionDrawer.module.css'

const activeStatus = '生效中'
function statusText(value: string) {
  const {
    reference: { text }
  } = getLanguage()
  switch (value) {
    case activeStatus:
      return text('User.DiagActive')
    case '账号停用':
      return text('User.DiagAccountOff')
    case '角色停用':
      return text('User.DiagRoleOff')
    case '应用管理员':
      return text('User.DiagAppAdmin')
    case '未绑定数据资源':
      return text('User.DiagUnbound')
    case '资源无效':
      return text('User.DiagBadResource')
    case '无匹配范围':
      return text('User.DiagNoScope')
    case '指定公司范围':
      return text('User.DiagCompany')
    case '可见记录的创建人':
      return text('User.DiagCreators')
    case '未生效':
      return text('RolePermission.Pending')
    case '已过期':
      return text('RolePermission.Expired')
    case '系统管理员':
      return text('User.DiagAdmin')
    case '已授权':
      return text('RolePermission.Granted')
    case '未授权':
      return text('RolePermission.Denied')
    case '全部数据':
      return text('RolePermission.AllData')
    default:
      return value
  }
}
function useActions() {
  const { ui } = useLanguage()
  return new Map([
    ['query', ui('Button.Search')],
    ['create', ui('Button.Create')],
    ['edit', ui('Button.Edit')],
    ['update', ui('Button.Edit')],
    ['delete', ui('Button.Delete')]
  ])
}
function Menus({ nodes }: { nodes: Menu[] }) {
  const {
    reference: { text }
  } = useLanguage()

  const actions = useActions()
  return (
    <ul className={styles.tree}>
      {nodes.map((n) => (
        <li key={n.id}>
          <strong>{n.menuName}</strong> <span>{n.menuUrl}</span>
          {n.deniedActions.length > 0 && (
            <div>
              {text('User.DiagRestricted')} ·{' '}
              {n.deniedActions.map((a) => actions.get(a) ?? a).join('、')}
            </div>
          )}
          {n.children.length > 0 && <Menus nodes={n.children} />}
        </li>
      ))}
    </ul>
  )
}

function Features({ data }: { data: PermissionReport }) {
  const {
    reference: { text }
  } = useLanguage()

  const actions = useActions()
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
          placeholder={text('User.DiagSearch')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Select
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: text('RolePermission.All') },
            { value: 'allowed', label: text('RolePermission.Granted') },
            { value: 'denied', label: text('RolePermission.Denied') }
          ]}
        />
        {text('User.DiagTotal', { count: features.length })}
      </Space>
      {features.map((f) => (
        <details className={styles.row} key={f.code}>
          <summary>
            <Tag color={f.granted ? 'green' : 'default'}>
              {f.granted ? text('RolePermission.Granted') : text('RolePermission.Denied')}
            </Tag>
            {f.name} <code>{f.code}</code>
          </summary>
          <div>
            {text('User.DiagSource')} ·{' '}
            {f.sources.map((s) => s.code + '（' + statusText(s.status) + '）').join('、') ||
              (f.granted ? text('User.DiagAdmin') : text('User.DiagNoRole'))}
          </div>
          {f.resourceCode && (
            <div>
              {text('User.DiagResource')} · {f.resourceCode}
            </div>
          )}
          {f.routes.length === 0 && <div>{text('User.DiagNoApi')}</div>}
          {f.routes.map((r, i) => (
            <div key={i}>
              <Tag color={r.allowed ? 'green' : 'red'}>
                {r.allowed ? text('User.DiagAllowed') : text('User.DiagDenied')}
              </Tag>
              <code>
                {r.method} {r.path}
              </code>{' '}
              · {actions.get(r.action) ?? r.action}
            </div>
          ))}
        </details>
      ))}
      {!features.length && <Empty description={text('RolePermission.NoMatch')} />}
    </>
  )
}

function Roles({ data }: { data: PermissionReport }) {
  const {
    reference: { text }
  } = useLanguage()

  const scopes = scopeOptions(text)
  return (
    <>
      {data.roles.map((r, i) => (
        <section className={styles.row} key={i}>
          <Tag>{r.data ? text('DataRole.Title') : text('CrudRole.Title')}</Tag>
          <strong>{r.name}</strong> <code>{r.code}</code>
          <div>
            <Tag color={r.status === activeStatus ? 'green' : 'orange'}>{statusText(r.status)}</Tag>
            {text('RolePermission.Period', {
              start: r.start?.slice(0, 10) || text('RolePermission.Unlimited'),
              end: r.end?.slice(0, 10) || text('RolePermission.Unlimited')
            })}
          </div>
          {r.data && !r.rules.length && <div>{text('User.DiagNoRules')}</div>}
          {r.rules.map((rule, k) => (
            <div key={k}>
              {rule.resource} · {scopes[rule.scope - 1]?.label ?? text('User.DiagUnknown')}
              {rule.target
                ? ' #' + rule.target
                : rule.scope >= 5 && rule.scope <= 7
                  ? text('User.DiagInvalid')
                  : ''}
              {rule.children && text('RolePermission.Children')}
              {!rule.enabled && ' · ' + text('User.DiagRuleOff')}
            </div>
          ))}
        </section>
      ))}
      {!data.roles.length && <Empty description={text('User.DiagEmpty')} />}
    </>
  )
}

function Report({ data }: { data: PermissionReport }) {
  const {
    reference: { text }
  } = useLanguage()

  const app = data.apps.find((a) => a.id === data.selected)
  if (!app) return <Empty description={text('User.DiagNoApps')} />
  if (!data.local)
    return (
      <>
        <Alert
          type="warning"
          message={
            app.allowed
              ? text('User.DiagExternal')
              : text('User.DiagUnavailable') + ' · ' + statusText(app.status)
          }
          description={text('User.DiagConfig')}
        />
        <Roles data={data} />
      </>
    )
  return (
    <>
      <Alert
        type="info"
        message={app.name + ' · ' + statusText(app.status)}
        description={text('User.DiagHelp')}
      />
      <Tabs
        items={[
          {
            key: 'menu',
            label: text('User.DiagMenus'),
            children: data.menus.length ? (
              <Menus nodes={data.menus} />
            ) : (
              <Empty description={text('User.DiagNoMenus')} />
            )
          },
          {
            key: 'features',
            label:
              text('User.DiagFunctions') +
              ' (' +
              data.features.filter((f) => f.granted).length +
              '/' +
              data.features.length +
              ')',
            children: <Features data={data} />
          },
          { key: 'roles', label: text('User.DiagRoles'), children: <Roles data={data} /> },
          {
            key: 'scope',
            label: text('RolePermission.Scope'),
            children: (
              <>
                {data.scopes.map((s) => (
                  <section key={s.code} className={styles.row}>
                    <strong>{s.name}</strong> <code>{s.code}</code>
                    <div>
                      <Tag color={s.allowed ? 'green' : 'red'}>
                        {s.allowed ? text('User.DiagListAllowed') : text('User.DiagListDenied')}
                      </Tag>
                      {s.resourceCode && s.resourceCode + ' · '}
                      {statusText(s.reason)}
                    </div>
                    {s.labels.length > 0 && (
                      <details>
                        <summary>{text('User.DiagDetails', { count: s.labels.length })}</summary>
                        {s.labels.map((l) => (
                          <div key={l}>{l}</div>
                        ))}
                      </details>
                    )}
                  </section>
                ))}
                {!data.scopes.length && <Empty description={text('User.DiagModules')} />}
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
  const {
    reference: { text },
    ui,
    rtl
  } = useLanguage()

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
        if (!request.signal.aborted)
          setError(e instanceof Error ? e.message : text('User.DiagFailed'))
      })
    return () => request.abort()
  }, [app, version, user.id, text])
  function reload(id?: number) {
    setError('')
    setData(undefined)
    setApp(id)
    setVersion((v) => v + 1)
  }
  return (
    <PageDrawer
      placement={rtl ? 'left' : 'right'}
      title={text('User.Inspect') + ' · ' + user.userName + ' · ' + user.nickName}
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
            aria-label={text('User.DiagApp')}
            placeholder={text('User.DiagSelect')}
            value={data.selected || undefined}
            options={data.apps.map((a) => ({
              value: a.id,
              label: a.name + ' · ' + a.code + ' · ' + statusText(a.status)
            }))}
            onChange={(value) => reload(value)}
          />
          <Report data={data} />
        </>
      )}
    </PageDrawer>
  )
}
