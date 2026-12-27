import { useMemo, useRef, useState } from 'react'
import { Button, Checkbox, Empty, Input, Modal, Segmented, Tooltip } from 'antd'
import {
  AppstoreOutlined,
  InfoCircleOutlined,
  CheckCircleOutlined,
  DownOutlined,
  MinusCircleOutlined,
  RightOutlined
} from '@ant-design/icons'
import useLanguage from '@shared/i18n/useLanguage'
import type { Feature, RoleGrants } from '@/types/Auth/CrudGrant'

import {
  branches,
  filterBranches,
  lookupLabel,
  menuGroups,
  matching,
  remainingOperations,
  toggle,
  type Branch,
  type Scope
} from './grants'
import styles from './index.module.css'

interface Props {
  data: RoleGrants
  checked: Set<number>
  onChange: (ids: Set<number>) => void
}
const actions: Record<string, string> = {
  view: '查询',
  create: '新增',
  edit: '编辑',
  delete: '删除',
  lookup: '列表引用',
  grant: '授权维护',
  inspect: '权限诊断',
  disconnect: '强制下线',
  dashboard: '日志看板',
  purge: '彻底删除',
  download: '下载'
}

function operationLabel(feature: Feature, root: Feature, chinese: boolean) {
  const module = root.code.replace(/\.view$/, '')
  if (chinese && root.code.endsWith('.view') && feature.code.startsWith(module + '.'))
    return actions[feature.code.slice(module.length + 1)] ?? feature.name
  return chinese ? lookupLabel(feature) : feature.name
}

export default function FeatureTree({ data, checked, onChange }: Props) {
  const { langCode } = useLanguage()
  const accessLabel = langCode.startsWith('zh')
    ? '菜单访问'
    : langCode.startsWith('ar')
      ? 'الوصول إلى القائمة'
      : 'Menu access'
  const [pending, setPending] = useState<{ next: Set<number>; operations: Feature[] }>()
  const list = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState<Scope>('all')
  const [collapsed, setCollapsed] = useState(new Set<number>())
  const groups = useMemo(() => menuGroups(branches(data)), [data])
  const canAssign = (f: Feature) =>
    !data.readOnlyReason && (!data.assignable || data.assignable.includes(f.id))
  const word = query.trim().toLowerCase()
  const filtered = scope !== 'all' || !!word
  const visible = groups.flatMap(({ id, title, roots }) => {
    const pages = roots.flatMap((root) => {
      const matchMenu = [title, root.menu, title + ' / ' + root.menu].some((name) =>
        name.toLowerCase().includes(word)
      )
      const items = matching([root], matchMenu ? '' : word, checked, scope, accessLabel)
      return items.length ? [{ root, items }] : []
    })
    return pages.length ? [{ id, title, pages, items: pages.flatMap((page) => page.items) }] : []
  })
  const matches = visible.flatMap((g) => g.items)
  const ids = new Set(matches.map((f) => f.id))
  function resetView() {
    setCollapsed(new Set())
    if (list.current) list.current.scrollTop = 0
  }
  function select(items: Feature[], on: boolean) {
    const next = toggle(data, checked, items, on)
    const operations = on ? [] : remainingOperations(data, checked, next)
    if (operations.length) setPending({ next, operations })
    else onChange(next)
  }
  function revoke(includeOperations: boolean) {
    if (!pending) return
    const { next, operations } = pending
    onChange(includeOperations ? toggle(data, next, operations, false) : next)
    setPending(undefined)
  }
  function selection(items: Feature[], label: string) {
    const editable = items.filter(canAssign)
    const targets = editable.length ? editable : items
    const count = targets.filter((f) => checked.has(f.id)).length
    return (
      <Checkbox
        aria-label={label}
        disabled={!editable.length}
        checked={!!targets.length && count === targets.length}
        indeterminate={count > 0 && count < targets.length}
        onChange={(e) => select(editable, e.target.checked)}
      />
    )
  }
  function expand(id: number) {
    const next = new Set(collapsed)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setCollapsed(next)
  }
  function render(node: Branch, root: Feature): React.ReactNode {
    const f = node.feature
    const label = node.group ? accessLabel : operationLabel(f, root, langCode.startsWith('zh'))
    const deeper = f.id !== root.id && !!node.children.length
    return (
      <li key={f.id} className={deeper ? styles.nested : undefined}>
        {ids.has(f.id) ? (
          <Tooltip
            title={
              <>
                {f.name} · <code>{f.code}</code>
              </>
            }
          >
            <Checkbox
              aria-label={label + ' · ' + f.name + ' · ' + f.code}
              disabled={!canAssign(f)}
              checked={checked.has(f.id)}
              onChange={(e) => select([f], e.target.checked)}
            >
              {label}
            </Checkbox>
          </Tooltip>
        ) : (
          deeper && <span className={styles.path}>{f.name}</span>
        )}
        {!!node.children.length && <ul>{node.children.map((child) => render(child, root))}</ul>}
      </li>
    )
  }
  const missing = data.features.filter(
    (f) => f.code.endsWith('.lookup') && checked.has(f.parentId) && !checked.has(f.id)
  )
  return (
    <div className={styles.features}>
      <Segmented<Scope>
        className={styles.scopeTabs ?? ''}
        aria-label="授权状态"
        block
        value={scope}
        options={[
          { label: '全部功能', value: 'all', icon: <AppstoreOutlined aria-hidden /> },
          { label: '已授权', value: 'selected', icon: <CheckCircleOutlined aria-hidden /> },
          { label: '未授权', value: 'available', icon: <MinusCircleOutlined aria-hidden /> }
        ]}
        onChange={(value) => {
          setScope(value)
          resetView()
        }}
      />
      <div className={styles.tools}>
        <Input
          allowClear
          placeholder="搜索菜单、功能或编码"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            resetView()
          }}
        />
        <div className={styles.selectAll}>
          {selection(matches, filtered ? '全选匹配项' : '全选')}
          <span>
            {filtered ? '匹配' : '全选'}（{matches.length}）
          </span>
          <Tooltip title="菜单访问包含页面查询。勾选新增、编辑或删除会自动勾选菜单访问。首次勾选菜单访问会带上列表引用，列表引用可单独调整。">
            <Button type="text" size="small" aria-label="授权说明" icon={<InfoCircleOutlined />} />
          </Tooltip>
        </div>
        <div className={styles.expandTools}>
          <Button size="small" type="link" disabled={!collapsed.size} onClick={resetView}>
            全部展开
          </Button>
          <Button
            size="small"
            type="link"
            disabled={!visible.some((g) => !collapsed.has(g.id))}
            onClick={() => setCollapsed(new Set(visible.map((g) => g.id)))}
          >
            全部收起
          </Button>
        </div>
      </div>
      <div ref={list} className={styles.permissionList} role="region" aria-label="权限列表">
        {missing.length > 0 && (
          <div className={styles.warning}>
            缺少列表引用 ·{' '}
            {missing.map((f) => (langCode.startsWith('zh') ? lookupLabel(f) : f.name)).join('、')}
          </div>
        )}
        {visible.map(({ id, title, pages, items }) => {
          const count = items.filter((f) => checked.has(f.id)).length
          const open = !collapsed.has(id)
          return (
            <section key={id} className={styles.group}>
              <div className={styles.groupHeader}>
                {selection(items, '全选本组 · ' + title)}
                <button
                  type="button"
                  aria-expanded={open}
                  className={styles.groupToggle}
                  onClick={() => expand(id)}
                >
                  <span>{title}</span>
                  <span className={styles.count}>
                    {count}/{items.length}
                  </span>
                  {open ? <DownOutlined /> : <RightOutlined />}
                </button>
              </div>
              {open &&
                pages.map(({ root, items: operations }) => {
                  const name = root.menu || root.feature.name
                  const standalone =
                    root.group?.id === id && root.menu === title && pages.length === 1
                  return (
                    <div key={root.feature.id} className={styles.pageRow}>
                      {!standalone && (
                        <div className={styles.pageTitle}>
                          {selection(operations, '全选菜单 · ' + name)}
                          <span>{name}</span>
                        </div>
                      )}
                      <ul className={styles.tree}>
                        {filterBranches([root], ids).map((node) => render(node, root.feature))}
                      </ul>
                    </div>
                  )
                })}
            </section>
          )
        })}
        {!visible.length && (
          <Empty
            description={
              !word && scope === 'available' && data.features.length
                ? '当前应用的功能已全部授权'
                : !word && scope === 'selected'
                  ? '尚未授权任何功能'
                  : '没有匹配的功能'
            }
          />
        )}
      </div>
      <Modal
        title="同时撤销下属操作权限？"
        open={!!pending}
        onCancel={() => setPending(undefined)}
        footer={[
          <Button key="keep" onClick={() => revoke(false)}>
            保留操作权限
          </Button>,
          <Button key="remove" danger type="primary" onClick={() => revoke(true)}>
            同时撤销
          </Button>
        ]}
      >
        <p>
          取消菜单访问后，保留的操作仍有对应的接口权限。同时撤销仅影响下列操作，不会额外撤销列表引用。
        </p>
        <div className={styles.review}>
          {pending?.operations.map((f) => (
            <div key={f.id}>
              {f.name} · <code>{f.code}</code>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  )
}
