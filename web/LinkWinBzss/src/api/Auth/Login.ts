import { api } from '@/api'
import { getLanguage } from '@shared/i18n/useLanguage'
import type { SidebarNode } from '@shared/layouts/useSidebar'

function isSidebarNode(value: unknown): value is SidebarNode {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    'id' in value &&
    typeof value.id === 'number' &&
    Number.isSafeInteger(value.id) &&
    value.id > 0 &&
    (!('menuCode' in value) || typeof value.menuCode === 'string') &&
    (!('menuIcon' in value) || typeof value.menuIcon === 'string') &&
    (!('isExpand' in value) || value.isExpand === null || typeof value.isExpand === 'boolean') &&
    'menuName' in value &&
    typeof value.menuName === 'string' &&
    'menuUrl' in value &&
    typeof value.menuUrl === 'string' &&
    'children' in value &&
    Array.isArray(value.children) &&
    value.children.every(isSidebarNode)
  )
}

export async function fetchMenuTree(signal?: AbortSignal) {
  const result = await api<unknown>('/base/api/auth/menus?appsCode=BZSS', { signal })
  if (!Array.isArray(result) || !result.every(isSidebarNode)) {
    throw new Error(getLanguage().ui('Menu.Invalid'))
  }
  return result
}
