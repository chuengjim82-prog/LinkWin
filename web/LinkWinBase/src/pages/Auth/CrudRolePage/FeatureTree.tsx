import useLanguage from '@shared/i18n/useLanguage'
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
import type { Feature, RoleGrants } from '@/types/Auth/CrudGrant'

import {
  branches,
  filterBranches,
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
export default function FeatureTree({ data, checked, onChange }: Props) {
  const {
    reference: { text },
    ui
  } = useLanguage()

  const actions: Record<string, string> = {
    view: ui('Button.Search'),
    create: ui('Button.Create'),
    edit: ui('Button.Edit'),
    delete: ui('Button.Delete'),
    lookup: text('CrudRole.Lookup'),
    grant: text('CrudRole.Grant'),
    inspect: text('CrudRole.Inspect'),
    disconnect: text('CrudRole.Disconnect'),
    dashboard: text('CrudRole.Dashboard'),
    purge: text('CrudRole.Purge'),
    download: text('CrudRole.Download')
  }

  const accessLabel = text('CrudRole.Access')
  const lookups = new Map([
    ['fee-item.lookup', text('CrudRole.Fee')],
    ['fee-item-x-view.lookup', text('CrudRole.Income')],
    ['serv1-kind.lookup', text('CrudRole.Kind')],
    ['serv2-type.lookup', text('CrudRole.Type')],
    ['serv3-name.lookup', text('CrudRole.Product')],
    ['serv4-item.lookup', text('CrudRole.Service')]
  ])
  function lookup(f: Feature) {
    return lookups.get(f.code) ?? f.name
  }
  function operationLabel(feature: Feature, root: Feature) {
    const module = root.code.replace(/\.view$/, '')
    if (root.code.endsWith('.view') && feature.code.startsWith(module + '.'))
      return actions[feature.code.slice(module.length + 1)] ?? feature.name
    return lookup(feature)
  }
  const [pending, setPending] = useState<{ next: Set<number>; operations: Feature[] }>()
  const list = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState<Scope>('all')
  const [collapsed, setCollapsed] = useState(new Set<number>())
  const groups = useMemo(
    () =>
      menuGroups(
        branches(data, { hidden: text('CrudRole.Hidden'), publicMenu: text('CrudRole.Public') }),
        text('CrudRole.Unlinked')
      ),
    [data, text]
  )
  const canAssign = (f: Feature) =>
    !data.readOnlyReason && (!data.assignable || data.assignable.includes(f.id))
  const word = query.trim().toLowerCase()
  const filtered = scope !== 'all' || !!word
  const visible = groups.flatMap(({ id, title, roots }) => {
    const pages = roots.flatMap((root) => {
      const matchMenu = [title, root.menu, title + ' / ' + root.menu].some((name) =>
        name.toLowerCase().includes(word)
      )
      const items = matching([root], matchMenu ? '' : word, checked, scope, accessLabel, (f) =>
        operationLabel(f, root.feature)
      )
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
    const label = node.group ? accessLabel : operationLabel(f, root)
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
        aria-label={text('CrudRole.State')}
        block
        value={scope}
        options={[
          {
            label: text('RolePermission.All'),
            value: 'all',
            icon: <AppstoreOutlined aria-hidden />
          },
          {
            label: text('RolePermission.Granted'),
            value: 'selected',
            icon: <CheckCircleOutlined aria-hidden />
          },
          {
            label: text('RolePermission.Denied'),
            value: 'available',
            icon: <MinusCircleOutlined aria-hidden />
          }
        ]}
        onChange={(value) => {
          setScope(value)
          resetView()
        }}
      />
      <div className={styles.tools}>
        <Input
          allowClear
          placeholder={text('CrudRole.Search')}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            resetView()
          }}
        />
        <div className={styles.selectAll}>
          {selection(
            matches,
            filtered ? text('RolePermission.AllMatches') : text('RolePermission.SelectAll')
          )}
          <span>
            {filtered ? text('CrudRole.Match') : text('RolePermission.SelectAll')}（{matches.length}
            ）
          </span>
          <Tooltip title={text('CrudRole.Help')}>
            <Button
              type="text"
              size="small"
              aria-label={text('CrudRole.HelpTitle')}
              icon={<InfoCircleOutlined />}
            />
          </Tooltip>
        </div>
        <div className={styles.expandTools}>
          <Button size="small" type="link" disabled={!collapsed.size} onClick={resetView}>
            {text('CrudRole.Expand')}
          </Button>
          <Button
            size="small"
            type="link"
            disabled={!visible.some((g) => !collapsed.has(g.id))}
            onClick={() => setCollapsed(new Set(visible.map((g) => g.id)))}
          >
            {text('CrudRole.Collapse')}
          </Button>
        </div>
      </div>
      <div
        ref={list}
        className={styles.permissionList}
        role="region"
        aria-label={text('CrudRole.List')}
      >
        {missing.length > 0 && (
          <div className={styles.warning}>
            {text('CrudRole.Missing')} · {missing.map((f) => lookup(f)).join('、')}
          </div>
        )}
        {visible.map(({ id, title, pages, items }) => {
          const count = items.filter((f) => checked.has(f.id)).length
          const open = !collapsed.has(id)
          return (
            <section key={id} className={styles.group}>
              <div className={styles.groupHeader}>
                {selection(items, text('CrudRole.Group') + ' · ' + title)}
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
                          {selection(operations, text('CrudRole.Menu') + ' · ' + name)}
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
                ? text('CrudRole.Full')
                : !word && scope === 'selected'
                  ? text('CrudRole.None')
                  : text('RolePermission.NoMatch')
            }
          />
        )}
      </div>
      <Modal
        title={text('CrudRole.RevokeTitle')}
        open={!!pending}
        onCancel={() => setPending(undefined)}
        footer={[
          <Button key="keep" onClick={() => revoke(false)}>
            {text('CrudRole.Keep')}
          </Button>,
          <Button key="remove" danger type="primary" onClick={() => revoke(true)}>
            {text('CrudRole.Revoke')}
          </Button>
        ]}
      >
        <p>{text('CrudRole.RevokeHelp')} </p>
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
