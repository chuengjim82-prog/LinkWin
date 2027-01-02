import type { PagedQuery } from '@/types/Common/Api'
/** 菜单类型的接口代码，界面标签由展示层维护。 */
export enum AppsMenuType {
  Directory = 'dir',
  Menu = 'menu'
}

export function isAppsMenuType(value: unknown): value is AppsMenuType {
  return value === AppsMenuType.Directory || value === AppsMenuType.Menu
}

export interface AppsMenuDto {
  nameLtId: number
  menuName: string
  id: number
  appsId: number | null
  crudInfoId: number | null
  parentId: number
  menuCode: string
  names: Record<string, string>
  menuType: string
  iconName: string
  routePath: string | null
  redirect: string | null
  openType: boolean | null
  sortIndex: number
  isExpand: boolean | null
  isHided: boolean
  allowAny: boolean
  remark: string | null
  isDeleted: boolean
  creatorId: number
  creatorNic: string
  createTime: string
  updaterId: number | null
  updaterNic: string | null
  updateTime: string | null
  deleterId: number | null
  deleterNic: string | null
  deleteTime: string | null
}

export interface AppsMenuCreateDto {
  appsId: number | null
  crudInfoId: number | null
  parentId: number
  menuCode: string
  names: Record<string, string>
  menuType: AppsMenuType
  iconName: string
  routePath: string | null
  redirect: string | null
  openType: boolean | null
  sortIndex: number
  isExpand: boolean | null
  isHided: boolean
  allowAny: boolean
  remark: string | null
}

export interface AppsMenuUpdateDto {
  appsId: number | null
  crudInfoId: number | null
  parentId: number
  menuCode: string
  names: Record<string, string>
  menuType: AppsMenuType
  iconName: string
  routePath: string | null
  redirect: string | null
  openType: boolean | null
  sortIndex: number
  isExpand: boolean | null
  isHided: boolean
  allowAny: boolean
  remark: string | null
}

export interface AppsMenuQueryDto extends PagedQuery {
  all?: boolean
}
