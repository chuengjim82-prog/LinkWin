import type { MenuNode } from '@/types/auth'

export const featurePath = '/auth/crud-infos'
export const endpointPath = '/auth/crud-items'

export function findMenu(nodes: MenuNode[], path: string): MenuNode | undefined {
  for (const node of nodes) {
    if (node.menuUrl === path) return node
    const child = findMenu(node.children, path)
    if (child) return child
  }
}

// 原始菜单仍用于判断接口权限，导航不再提供独立的接口入口。
export function navigationMenus(nodes: MenuNode[]) {
  if (!findMenu(nodes, endpointPath)) return nodes
  function prune(items: MenuNode[]): MenuNode[] {
    return items.flatMap((item) => {
      if (item.menuUrl === endpointPath) return prune(item.children)
      if (!item.children.length) return [item]
      const children = prune(item.children)
      return children.length || item.menuUrl ? [{ ...item, children }] : []
    })
  }
  return prune(nodes)
}
