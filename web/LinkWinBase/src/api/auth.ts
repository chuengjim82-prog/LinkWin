import type { LanguageOption } from '@shared/sso'
import { appsCode } from '@/branding'
import { apiGet, invalidApiResponse } from './request'
import { sso } from '@/sso'
import { message } from 'antd'
import type { MenuNode, UserAppOption } from '@/types/auth'

export async function fetchLanguages() {
  const options = await apiGet<LanguageOption[]>('/auth/languages')
  if (
    !Array.isArray(options) ||
    !options.every(
      (item) =>
        item &&
        Number.isSafeInteger(item.language) &&
        item.language > 0 &&
        typeof item.langName === 'string'
    )
  )
    return invalidApiResponse()
  return options
}

export async function fetchUserAppOptions(userId: number | null) {
  const items = await apiGet<UserAppOption[], { userId: number }>(
    '/auth/users/app-options',
    userId === null ? undefined : { userId }
  )
  if (
    !Array.isArray(items) ||
    !items.every(
      (app: UserAppOption) =>
        app &&
        Number.isSafeInteger(app.id) &&
        app.id > 0 &&
        typeof app.granted === 'boolean' &&
        (app.appsName == null || typeof app.appsName === 'string') &&
        (app.appsCode == null || typeof app.appsCode === 'string')
    )
  )
    return invalidApiResponse()
  return items
}

export async function login(userName: string, password: string) {
  const result = await sso.login({ userName, password }).catch((error: unknown) => {
    message.error(error instanceof Error ? error.message : '登录失败')
    throw error
  })
  if (
    !result ||
    typeof result.token !== 'string' ||
    !result.token.trim() ||
    typeof result.userName !== 'string' ||
    !result.userName.trim() ||
    typeof result.nickName !== 'string'
  )
    return invalidApiResponse()
  return result
}

function isMenuNode(value: unknown): value is MenuNode {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    'id' in value &&
    typeof value.id === 'number' &&
    Number.isSafeInteger(value.id) &&
    value.id > 0 &&
    'parentId' in value &&
    typeof value.parentId === 'number' &&
    Number.isSafeInteger(value.parentId) &&
    'menuName' in value &&
    typeof value.menuName === 'string' &&
    'menuUrl' in value &&
    typeof value.menuUrl === 'string' &&
    'menuIcon' in value &&
    typeof value.menuIcon === 'string' &&
    'children' in value &&
    isMenuTree(value.children)
  )
}

function isMenuTree(value: unknown): value is MenuNode[] {
  return Array.isArray(value) && value.every(isMenuNode)
}

export async function fetchMenuTree() {
  const query = import.meta.env.DEV ? { appsCode, includeDeveloperMenus: true } : { appsCode }
  const result = await apiGet<unknown, typeof query>('/auth/menus', query)
  if (!isMenuTree(result)) return invalidApiResponse()
  // 旧版本机接口没有开发标记，只向管理员返回日志入口。始终使用菜单表中的真实记录。
  const local = ['localhost', '127.0.0.1', '[::1]']
  const apiHost = new URL(import.meta.env.VITE_API_BASE_URL || '/', location.origin).hostname
  const legacyAdmin =
    import.meta.env.DEV &&
    local.includes(apiHost) &&
    local.includes(location.hostname) &&
    result.some((group) => group.children.some((item) => item.menuUrl === '/logs/login'))
  function visible(nodes: MenuNode[]): MenuNode[] {
    return nodes
      .filter(
        (item) =>
          !item.menuUrl.startsWith('/dev/') ||
          (import.meta.env.DEV && (item.developerMenu ?? legacyAdmin))
      )
      .map((item) => ({ ...item, children: visible(item.children) }))
      .filter((item) => item.menuName !== '开发管理' || item.children.length > 0)
  }
  return visible(result)
}
