import type { Changes, Feature, Member, RoleGrants } from '@/api/crudGrants'

export function changes(data: RoleGrants, checked: Set<number>, members: Member[]): Changes {
  const original = new Set(data.selected)
  const previous = new Map(data.members.map((m) => [m.userId, m]))
  const current = new Set(members.map((m) => m.userId))
  return {
    version: data.version,
    add: [...checked].filter((id) => !original.has(id)),
    remove: data.selected.filter((id) => !checked.has(id)),
    members: members.filter((m) => {
      const old = previous.get(m.userId)
      return !old || old.begDate !== m.begDate || old.endDate !== m.endDate
    }),
    removeUsers: [...previous.keys()].filter((id) => !current.has(id))
  }
}

export interface Branch {
  feature: Feature
  menu: string
  children: Branch[]
}

export function branches(data: RoleGrants) {
  const menus = new Map(data.menus.map((m) => [m.id, m]))
  const titles = new Map<number, string[]>()
  for (const menu of data.menus) {
    if (!menu.featureId) continue
    let path = menu.name + (menu.isHided ? '（隐藏）' : '') + (menu.allowAny ? '（公开菜单）' : '')
    const seen = new Set([menu.id])
    let parent = menus.get(menu.parentId)
    while (parent && !seen.has(parent.id)) {
      path = parent.name + ' / ' + path
      seen.add(parent.id)
      parent = menus.get(parent.parentId)
    }
    titles.set(menu.featureId, [...(titles.get(menu.featureId) ?? []), path])
  }
  const all = new Map<number, Branch>()
  for (const feature of data.features) {
    all.set(feature.id, { feature, menu: titles.get(feature.id)?.join('、') ?? '', children: [] })
  }
  const roots: Branch[] = []
  for (const node of all.values()) {
    const parent = all.get(node.feature.parentId)
    if (parent) parent.children.push(node)
    else roots.push(node)
  }
  return roots
}

export function filterBranches(nodes: Branch[], query: string): Branch[] {
  const word = query.trim().toLowerCase()
  if (!word) return nodes
  return nodes.flatMap((node) => {
    if (
      [node.feature.code, node.feature.name, node.menu].some((s) => s.toLowerCase().includes(word))
    )
      return [node]
    const children = filterBranches(node.children, word)
    return children.length ? [{ ...node, children }] : []
  })
}

export function flatten(nodes: Branch[]): Feature[] {
  return nodes.flatMap((node) => [node.feature, ...flatten(node.children)])
}

export function toggle(data: RoleGrants, checked: Set<number>, features: Feature[], on: boolean) {
  const next = new Set(checked)
  const ids = new Set(features.map((f) => f.id))
  if (on) {
    for (const f of data.features) {
      if (ids.has(f.id) || (ids.has(f.parentId) && f.code.endsWith('.lookup'))) next.add(f.id)
    }
  } else for (const id of ids) next.delete(id)
  return next
}

export function matching(nodes: Branch[], query: string): Feature[] {
  const word = query.trim().toLowerCase()
  return nodes.flatMap((n) => [
    ...([n.feature.code, n.feature.name, n.menu].some((s) => s.toLowerCase().includes(word))
      ? [n.feature]
      : []),
    ...matching(n.children, word)
  ])
}
