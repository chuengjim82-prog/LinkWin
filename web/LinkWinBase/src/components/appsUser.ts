import { getLanguage } from '@shared/i18n/languageStore'
import type { AppsInfoDto } from '@/types/Auth/AppsInfo'
import type { UserDto } from '@/types/Auth/User'
export type AppOption = Pick<AppsInfoDto, 'id' | 'appsName'>
export type UserOption = Pick<UserDto, 'id' | 'userName'>

export function appLabel(app: AppOption) {
  return `${app.appsName?.trim() || getLanguage().ui('Form.UnnamedEntity', { name: getLanguage().ui('Form.App') })}（${app.id}）`
}

export function userLabel(user: UserOption) {
  return `${user.userName.trim() || getLanguage().ui('Form.UnnamedEntity', { name: getLanguage().ui('Form.User') })}（${user.id}）`
}
