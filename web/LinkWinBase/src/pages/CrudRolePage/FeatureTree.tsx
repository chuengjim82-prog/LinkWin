import { useMemo, useState } from 'react'
import { Button, Checkbox, Empty, Input, Space, Tag } from 'antd'
import type { Feature, RoleGrants } from '@/api/crudGrants'
import { branches, filterBranches, flatten, matching, toggle, type Branch } from './grants'
import styles from './index.module.css'

interface Props {
  data: RoleGrants
  checked: Set<number>
  onChange: (ids: Set<number>) => void
}
export default function FeatureTree({ data, checked, onChange }: Props) {
  const [query, setQuery] = useState('')
  const tree = useMemo(() => branches(data), [data])
  const visible = filterBranches(tree, query)
  const matches = matching(visible, query)
  function set(features: Feature[], on: boolean) {
    onChange(toggle(data, checked, features, on))
  }
  function render(node: Branch): React.ReactNode {
    const f = node.feature
    const group = flatten([node])
    const count = group.filter((x) => checked.has(x.id)).length
    const branch = node.children.length > 0
    const item = (
      <Checkbox checked={checked.has(f.id)} onChange={(e) => set([f], e.target.checked)}>
        {f.name} <code>{f.code}</code>
      </Checkbox>
    )
    return (
      <li key={f.id}>
        {node.menu && <div className={styles.path}>{node.menu}</div>}
        <div className={styles.row}>
          {item}
          {branch && !query.trim() && (
            <Space size={4}>
              <Tag>
                {count}/{group.length}
              </Tag>
              <Button size="small" onClick={() => set(group, count !== group.length)}>
                {count === group.length ? '清空本组' : '全选本组'}
              </Button>
            </Space>
          )}
        </div>
        {branch && <ul>{node.children.map(render)}</ul>}
      </li>
    )
  }
  const missing = data.features.filter(
    (f) => f.code.endsWith('.lookup') && checked.has(f.parentId) && !checked.has(f.id)
  )
  return (
    <>
      <div className={styles.hint}>
        勾选页面会同时选择其列表引用。取消页面不会移除单独授权的操作和引用。
      </div>
      <Input
        allowClear
        placeholder="搜索菜单、功能或编码"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className={styles.tools}>
        <span>已选 {checked.size} 项</span>
        <Space wrap>
          <Button disabled={!matches.length} onClick={() => set(matches, true)}>
            {query.trim() ? '全选匹配项' : '全选'}
          </Button>
          <Button disabled={!matches.length} onClick={() => set(matches, false)}>
            {query.trim() ? '取消匹配项' : '清空选择'}
          </Button>
        </Space>
      </div>
      {missing.length > 0 && (
        <div className={styles.warning}>
          以下页面缺少列表引用 · {missing.map((f) => f.code).join('、')}
        </div>
      )}
      {visible.length ? (
        <ul className={styles.tree}>{visible.map(render)}</ul>
      ) : (
        <Empty description="没有匹配的功能" />
      )}
    </>
  )
}
