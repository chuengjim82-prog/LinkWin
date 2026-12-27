import { useEffect, useState } from 'react'
import { Alert, Button, Drawer, Empty, Input, Select, Spin, Tag } from 'antd'
import { SafetyCertificateOutlined, SearchOutlined } from '@ant-design/icons'
import type { PermissionReport } from '@/types/Auth/PermissionCheck'
import { checkPermissions } from '@/api/Auth/PermissionCheck'
import styles from './PermissionCheck.module.css'

const checks = {
  unavailable: ['清单未接入', '未完成接口比对。请检查对应服务和接口清单配置。'],
  duplicate: ['重复映射', '核对同一应用内的关联功能。当前需同时拥有这些权限。'],
  orphan: ['接口缺少所属功能', '核对接口记录和所属应用，重新关联有效功能。'],
  stale: ['接口未找到', '核对服务版本、请求方法和路径，确认是否需要更新映射。'],
  missing: ['接口未映射', '确认是否需要功能授权。公共接口或独立策略保护的接口可单独评估。'],
  brokenMenu: ['菜单绑定失效', '在菜单管理中重新选择本应用的有效功能。'],
  menu: ['菜单未绑定', '在菜单管理中绑定页面查询功能，或确认是否为公开菜单。'],
  brokenData: ['数据资源失效', '在功能列表中重新选择同一应用的有效数据资源。'],
  scope: ['数据范围未启用', '当前未配置数据范围限制。如需隔离，先配置数据角色和规则，再绑定资源。'],
  brokenRole: ['角色关联失效', '核对角色功能关联中的失效功能或跨应用绑定。'],
  emptyRole: ['角色没有有效功能', '检查该角色是否仍需启用，并按岗位需要分配功能。']
} as const

const names = new Map([
  ['BASE', '管理后台'],
  ['BZSS', '业务系统'],
  ['FINS', '财务系统'],
  ['—', '所属应用未知']
])
function appName(code: string) {
  return names.get(code) ?? code
}

export default function PermissionCheck() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button icon={<SafetyCertificateOutlined />} onClick={() => setOpen(true)}>
        权限检查
      </Button>
      {open && <ReportDrawer close={() => setOpen(false)} />}
    </>
  )
}

function ReportDrawer({ close }: { close: () => void }) {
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
      title="权限检查"
      size={720}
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
          重新检查
        </Button>
      }
    >
      {pending && <Spin description="正在核对权限配置" />}
      {error && (
        <Alert type="error" showIcon title="检查失败，请确认服务已更新且具备功能列表查询权限。" />
      )}
      {report && (
        <>
          <div className={styles.filters}>
            <Select
              aria-label="筛选应用"
              value={app}
              onChange={(v) => {
                setApp(v)
                setKind('')
              }}
              options={[
                { label: '全部应用', value: '' },
                ...apps.map((code) => ({ value: code, label: appName(code) }))
              ]}
            />
            <Select
              aria-label="检查类型"
              value={kind}
              onChange={setKind}
              options={[
                { label: '全部类型', value: '' },
                ...groups.map((g) => ({
                  value: g.key,
                  label: g.title + ' (' + g.rows.length + ')'
                }))
              ]}
            />
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="搜索路径、功能、角色或菜单编码"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setKind('')
              }}
            />
          </div>
          <p className={styles.note}>
            仅检查配置，不修改授权。公开菜单和登录后的选项查询免绑定，报价和海运订单接口暂不检查。未映射不代表允许访问。
          </p>
          {incomplete && (
            <Alert
              type="warning"
              showIcon
              title={
                '接口检查未完成 · ' +
                scoped
                  .filter((i) => i.kind === 'unavailable')
                  .map((i) => i.target)
                  .join('、')
              }
            />
          )}
          {!visible.length && (
            <Empty description={kind || word ? '没有匹配的检查项' : '当前检查范围内未发现问题'} />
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
                  <code>{i.target}</code>
                </div>
              ))}
            </section>
          ))}
        </>
      )}
    </Drawer>
  )
}
