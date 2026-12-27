import type { MenuNode } from '@/types/Auth/Login'

export const featurePath = '/auth/crud-info'
export const endpointPath = '/auth/crud-item'

export function findMenu(nodes: MenuNode[], path: string): MenuNode | undefined {
  for (const node of nodes) {
    if (node.menuUrl === path) return node
    const child = findMenu(node.children, path)
    if (child) return child
  }
}
