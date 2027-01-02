import useLanguage from '@shared/i18n/useLanguage'
import { useState } from 'react'
import { Button, Checkbox, Empty, Input, Space, Tag } from 'antd'
import type { Grants } from '@/types/Auth/DataGrant'

import { resourceTree, resourceIds, selectResources, type ResourceNode } from './resourceSelection'
import styles from './index.module.css'

interface Props {
  data: Grants
  scope: number
  value?: number[]
  onChange?: (ids: number[]) => void
}

export default function ResourceTree({ data, scope, value = [], onChange }: Props) {
  const {
    reference: { text }
  } = useLanguage()

  const [search, setSearch] = useState('')
  const tree = resourceTree(data, search)
  const visible = resourceIds(tree)
  const checked = new Set(value)
  const existing = new Set(data.rules.filter((r) => r.scopeType === scope).map((r) => r.dataInfoId))
  function render(node: ResourceNode): React.ReactNode {
    const ids = resourceIds([node])
    const count = ids.filter((id) => checked.has(id)).length
    const box = (
      <Checkbox
        disabled={!ids.length}
        checked={ids.length > 0 && count === ids.length}
        indeterminate={count > 0 && count < ids.length}
        onChange={(e) => onChange?.(selectResources(value, ids, e.target.checked))}
      >
        {node.title} {!node.selectable && '（' + count + '/' + ids.length + '）'}
      </Checkbox>
    )
    return (
      <li key={node.key}>
        {node.selectable ? (
          <>
            {box}
            {existing.has(node.key) && <Tag color="orange">{text('DataRole.Existing')}</Tag>}
          </>
        ) : (
          <details open>
            <summary>{box}</summary>
            <ul>{node.children.map(render)}</ul>
          </details>
        )}
      </li>
    )
  }
  return (
    <div>
      <Input
        allowClear
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={text('DataRole.Search')}
      />
      <div className={styles.tools}>
        <span>{text('DataRole.Selected', { count: value.length })}</span>
        <Space wrap>
          <Button
            size="small"
            disabled={!visible.length}
            onClick={() => onChange?.(selectResources(value, visible, true))}
          >
            {search.trim() ? text('RolePermission.AllMatches') : text('RolePermission.SelectAll')}
          </Button>
          <Button
            size="small"
            disabled={!value.length}
            onClick={() => onChange?.(selectResources(value, visible, false))}
          >
            {search.trim() ? text('DataRole.Deselect') : text('DataRole.Clear')}
          </Button>
        </Space>
      </div>
      {tree.length ? (
        <ul className={styles.tree}>{tree.map(render)}</ul>
      ) : (
        <Empty
          description={
            data.resources.length ? text('DataRole.NoMatches') : text('DataRole.NoResources')
          }
        />
      )}
    </div>
  )
}
