import type { Changes, Feature, Member, RoleGrants } from '@/types/Auth/CrudGrant'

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
  group?: { id: number; title: string }
  children: Branch[]
}

export function branches(
  data: RoleGrants,
  labels = { hidden: '（隐藏）', publicMenu: '（公开菜单）' }
) {
  const menus = new Map(data.menus.map((m) => [m.id, m]))
  const titles = new Map<number, string[]>()
  const groups = new Map<number, { id: number; title: string }>()
  for (const menu of data.menus) {
    if (!menu.featureId) continue
    let path =
      menu.name + (menu.isHided ? labels.hidden : '') + (menu.allowAny ? labels.publicMenu : '')
    const seen = new Set([menu.id])
    let top = menu
    let parent = menus.get(menu.parentId)
    while (parent && !seen.has(parent.id)) {
      top = parent
      seen.add(parent.id)
      parent = menus.get(parent.parentId)
      if (parent && !seen.has(parent.id)) path = top.name + ' / ' + path
    }
    const group = groups.get(menu.featureId)
    if (!group) groups.set(menu.featureId, { id: top.id, title: top.name })
    else if (top.id !== group.id) path = top.name + ' / ' + path
    titles.set(menu.featureId, [...(titles.get(menu.featureId) ?? []), path])
  }
  const all = new Map<number, Branch>()
  for (const feature of data.features) {
    const group = groups.get(feature.id)
    all.set(feature.id, {
      feature,
      menu: titles.get(feature.id)?.join('、') ?? '',
      children: [],
      ...(group && { group })
    })
  }
  const roots: Branch[] = []
  for (const node of all.values()) {
    const parent = all.get(node.feature.parentId)
    if (parent && !node.group) parent.children.push(node)
    else roots.push(node)
  }
  return roots
}

export type Scope = 'all' | 'selected' | 'available'

export function menuGroups(nodes: Branch[], unlinked = '未关联菜单') {
  const groups = new Map<number, { id: number; title: string; roots: Branch[] }>()
  for (const node of nodes) {
    const group = node.group ?? { id: 0, title: unlinked }
    const entry = groups.get(group.id)
    if (entry) entry.roots.push(node)
    else groups.set(group.id, { ...group, roots: [node] })
  }
  return [...groups.values()]
}

export function filterBranches(nodes: Branch[], ids: Set<number>): Branch[] {
  return nodes.flatMap((node) => {
    const children = filterBranches(node.children, ids)
    return children.length || ids.has(node.feature.id) ? [{ ...node, children }] : []
  })
}

export function flatten(nodes: Branch[]): Feature[] {
  return nodes.flatMap((node) => [node.feature, ...flatten(node.children)])
}

export function toggle(data: RoleGrants, checked: Set<number>, features: Feature[], on: boolean) {
  const next = new Set(checked)
  if (data.readOnlyReason) return next
  const allowed = data.assignable ? new Set(data.assignable) : null
  const ids = new Set(features.filter((f) => !allowed || allowed.has(f.id)).map((f) => f.id))
  if (on) {
    // 只联动本次新增的操作。已单独取消的列表引用不因追加操作而恢复。
    for (const page of branches(data)) {
      if (!page.group || checked.has(page.feature.id) || (allowed && !allowed.has(page.feature.id)))
        continue
      if (
        flatten(page.children).some(
          (f) =>
            ids.has(f.id) && !checked.has(f.id) && /\.(create|edit|update|delete)$/i.test(f.code)
        )
      ) {
        ids.add(page.feature.id)
      }
    }
    for (const f of data.features) {
      if (allowed && !allowed.has(f.id)) continue
      if (ids.has(f.id) || (ids.has(f.parentId) && f.code.endsWith('.lookup'))) next.add(f.id)
    }
  } else for (const id of ids) next.delete(id)
  return next
}

// 只提示本次取消菜单访问后仍然选中的操作。独立菜单和列表引用不参与级联撤销。
export function remainingOperations(data: RoleGrants, checked: Set<number>, next: Set<number>) {
  return branches(data).flatMap((page) => {
    if (!page.group || !checked.has(page.feature.id) || next.has(page.feature.id)) return []
    return flatten(page.children).filter((f) => next.has(f.id) && !f.code.endsWith('.lookup'))
  })
}

const lookupLabels = new Map([
  ['fee-item.lookup', '引用费用项目'],
  ['fee-item-x-view.lookup', '引用业务收支定义'],
  ['serv1-kind.lookup', '引用业务类型'],
  ['serv2-type.lookup', '引用业务子类'],
  ['serv3-name.lookup', '引用产品服务'],
  ['serv4-item.lookup', '引用基础服务']
])

export function lookupLabel(feature: Feature) {
  return lookupLabels.get(feature.code) ?? feature.name
}

export function matching(
  nodes: Branch[],
  query: string,
  checked: Set<number>,
  scope: Scope,
  accessLabel = '菜单访问',
  displayLabel?: (feature: Feature) => string
): Feature[] {
  const word = query.trim().toLowerCase()
  return flatten(nodes).filter(
    (f) =>
      (scope === 'all' || checked.has(f.id) === (scope === 'selected')) &&
      ([f.code, f.name, lookupLabel(f), displayLabel?.(f)].some((s) =>
        s?.toLowerCase().includes(word)
      ) ||
        (accessLabel.toLowerCase().includes(word) &&
          nodes.some((node) => node.group && node.feature.id === f.id)))
  )
}
