import type { Grants, Resource, Rule } from '@/types/Auth/DataGrant'

export interface ResourceNode {
  key: number
  title: string
  selectable: boolean
  children: ResourceNode[]
}

export function resourceTree(data: Pick<Grants, 'directories' | 'resources'>, search = '') {
  const groups = new Map<number, ResourceNode>()
  const roots: ResourceNode[] = []
  function node(row: Resource, selectable: boolean): ResourceNode {
    return { key: row.value, title: row.label, selectable, children: [] }
  }
  for (const d of data.directories) groups.set(d.value, node(d, false))
  function append(parent: number, child: ResourceNode) {
    const children = groups.get(parent)?.children ?? roots
    children.push(child)
  }
  for (const d of data.directories) {
    const group = groups.get(d.value)
    if (group) append(d.parentId, group)
  }
  for (const r of data.resources) append(r.parentId, node(r, true))
  const term = search.trim().toLowerCase()
  function matches(n: ResourceNode): ResourceNode[] {
    if (n.title.toLowerCase().includes(term)) return [n]
    const children = n.children.flatMap(matches)
    return children.length ? [{ ...n, children }] : []
  }
  return roots.flatMap(matches)
}
export function resourceIds(nodes: ResourceNode[]): number[] {
  return nodes.flatMap((n) => (n.selectable ? [n.key] : resourceIds(n.children)))
}
export function selectResources(current: number[], ids: number[], checked: boolean) {
  const next = new Set(current)
  for (const id of ids) {
    if (checked) next.add(id)
    else next.delete(id)
  }
  return [...next]
}
export function selections(ids: number[], scope: number, rules: Rule[]) {
  const previous = new Map(
    rules.filter((r) => r.scopeType === scope).map((r) => [r.dataInfoId, r.id])
  )
  return ids.map((dataInfoId) => ({ dataInfoId, expectedRuleId: previous.get(dataInfoId) ?? 0 }))
}
