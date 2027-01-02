import { getLanguage } from '@shared/i18n/languageStore'
import { SupersededLoginError, type LanguageOption } from '@shared/sso'
import { apiGet, invalidApiResponse } from '@/api/Common/Request'
import { appsCode, sso } from '@/sso'
import { message } from 'antd'
import type { GrantedApp, MenuNode } from '@/types/Auth/Login'
import type { UserAppOption } from '@/types/Auth/User'

export function fetchGrantedApps(signal?: AbortSignal) {
  return apiGet<GrantedApp[]>('/auth/apps', undefined, signal)
}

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
    '/auth/user/app-options',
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
    if (error instanceof SupersededLoginError) throw error
    message.error(
      error instanceof Error ? error.message : getLanguage().reference.text('Login.Failed')
    )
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
    (!('menuCode' in value) || typeof value.menuCode === 'string') &&
    'menuName' in value &&
    typeof value.menuName === 'string' &&
    'menuUrl' in value &&
    typeof value.menuUrl === 'string' &&
    'menuIcon' in value &&
    typeof value.menuIcon === 'string' &&
    (!('isExpand' in value) || value.isExpand === null || typeof value.isExpand === 'boolean') &&
    'children' in value &&
    isMenuTree(value.children)
  )
}

function isMenuTree(value: unknown): value is MenuNode[] {
  return Array.isArray(value) && value.every(isMenuNode)
}

export async function fetchMenuTree() {
  const query = { appsCode }
  const result = await apiGet<unknown, typeof query>('/auth/menus', query)
  if (!isMenuTree(result)) return invalidApiResponse()
  return result
}
