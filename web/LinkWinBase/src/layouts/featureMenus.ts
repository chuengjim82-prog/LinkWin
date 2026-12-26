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
