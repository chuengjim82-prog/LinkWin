import type { PagedQuery } from './api'

export interface LoginRequest {
  userName: string
  password: string
}

export interface LoginResult extends Partial<import('@shared/sso').SessionLanguage> {
  token: string
  expiresIn: number
  userName: string
  nickName: string
}

export interface MenuNode {
  deniedActions?: string[]
  id: number
  parentId: number
  menuCode?: string
  menuName: string
  names?: Record<string, string>
  nameLtId?: number
  menuUrl: string
  menuIcon: string
  children: MenuNode[]
}

/** Auth 传输契约：与后端 DTO 对齐；日期为 JSON 字符串，可空属性仍会出现在响应中。 */
export interface UserGrant {
  appsId: number
  isAdmin: boolean
  begDate: string | null
  endDate: string | null
}
export interface UserDto {
  employeeId?: number
  employeeName?: string | null
  companyName?: string | null
  departmentName?: string | null
  grantedApps?: string | null
  language: number | null
  languageName: string | null
  id: number
  userName: string
  nickName: string
  avatar: string
  phone: string
  email: string
  isAdmin: boolean
  isActived: boolean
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

export interface UserCreateDto {
  language?: number | null
  appIds?: number[]
  employeeId?: number
  grants?: UserGrant[]
  userName: string
  nickName: string
  password: string
  avatar: string
  phone: string
  email: string
  isAdmin: boolean
  isActived: boolean
  remark: string | null
}

export interface UserUpdateDto {
  language?: number | null
  appIds?: number[]
  employeeId?: number
  grants?: UserGrant[]
  userName: string
  nickName: string
  password?: string | null
  avatar: string
  phone: string
  email: string
  isAdmin: boolean
  isActived: boolean
  remark: string | null
}

export type UserQueryDto = PagedQuery

export interface UserAppOption {
  id: number
  appsCode: string | null
  appsName: string | null
  granted: boolean
  isAdmin?: boolean
  begDate?: string | null
  endDate?: string | null
}

export interface AppsInfoDto {
  id: number
  appsCode: string | null
  nameLtId: number
  displayName: string
  names: Record<string, string>
  appsName: string | null
  appKey: string
  appSecret: string
  webUrl: string | null
  sortIndex: number | null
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

export interface AppsInfoCreateDto {
  appsCode: string | null
  names: Record<string, string>
  appKey: string
  appSecret: string
  webUrl: string | null
  sortIndex: number | null
  remark: string | null
}

export interface AppsInfoUpdateDto {
  appsCode: string | null
  names: Record<string, string>
  appKey: string
  appSecret: string
  webUrl: string | null
  sortIndex: number | null
  remark: string | null
}

export type AppsInfoQueryDto = PagedQuery

export interface AppsUserDto {
  id: number
  appsId: number | null
  userId: number | null
  isAdmin: boolean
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

export interface AppsUserCreateDto {
  appsId: number | null
  userId: number | null
  isAdmin: boolean
  remark: string | null
}

export interface AppsUserUpdateDto {
  appsId: number | null
  userId: number | null
  isAdmin: boolean
  remark: string | null
}

export type AppsUserQueryDto = PagedQuery

export interface DataInfoDto {
  id: number
  appsId: number
  parentId: number
  isSystem: boolean
  nameLtId: number
  displayName: string
  names: Record<string, string>
  dataCode: string
  dataType: number
  sortIndex: number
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

export interface DataInfoCreateDto {
  appsId: number
  parentId: number
  names: Record<string, string>
  dataCode: string
  dataType: number
  sortIndex: number
  remark: string | null
}

export interface DataInfoUpdateDto {
  appsId: number
  parentId: number
  names: Record<string, string>
  dataCode: string
  dataType: number
  sortIndex: number
  remark: string | null
}

export interface DataInfoQueryDto extends PagedQuery {
  all?: boolean
}

export interface CrudInfoDto {
  id: number
  appsId: number
  parentId: number
  dataInfoId: number
  nameLtId: number
  displayName: string
  crudName: string
  names: Record<string, string>
  crudCode: string
  crudType: number
  sortIndex: number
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

export interface CrudInfoCreateDto {
  dataInfoId: number | null
  appsId: number
  parentId: number
  names: Record<string, string>
  crudCode: string
  crudType: number
  sortIndex: number
  remark: string | null
}

export interface CrudInfoUpdateDto {
  dataInfoId: number | null
  appsId: number
  parentId: number
  names: Record<string, string>
  crudCode: string
  crudType: number
  sortIndex: number
  remark: string | null
}

export interface CrudInfoQueryDto extends PagedQuery {
  all?: boolean
}

export interface CrudItemDto {
  id: number
  crudInfoId: number
  action: string
  parentId: number
  method: string
  apiPath: string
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

export interface CrudItemCreateDto {
  crudInfoId: number
  action: string
  parentId: number
  method: string
  apiPath: string
  remark: string | null
}

export interface CrudItemUpdateDto {
  crudInfoId: number
  action: string
  parentId: number
  method: string
  apiPath: string
  remark: string | null
}

export interface CrudItemQueryDto extends PagedQuery {
  all?: boolean
}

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
  isHided: boolean
  allowAny: boolean
  remark: string | null
}

export interface AppsMenuQueryDto extends PagedQuery {
  all?: boolean
}

export interface CrudRoleDto {
  id: number
  appsId: number
  parentId: number
  roleCode: string | null
  roleName: string
  displayName: string
  nameLtId: number
  names: Record<string, string>
  isActived: boolean
  sortIndex: number
  isSystem: boolean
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

export interface CrudRoleCreateDto {
  appsId: number
  parentId: number
  roleCode: string | null
  names: Record<string, string>
  isActived: boolean
  sortIndex: number
  isSystem: boolean
  remark: string | null
}

export interface CrudRoleUpdateDto {
  appsId: number
  parentId: number
  roleCode: string | null
  names: Record<string, string>
  isActived: boolean
  sortIndex: number
  isSystem: boolean
  remark: string | null
}

export interface CrudRoleQueryDto extends PagedQuery {
  all?: boolean
}

export interface CrudRoleCrudDto {
  id: number
  crudRoleId: number
  crudInfoId: number
  isDeleted: boolean
  creatorId: number
  creatorNic: string
  createTime: string
  deleterId: number | null
  deleterNic: string | null
  deleteTime: string | null
}

export interface CrudRoleCrudCreateDto {
  crudRoleId: number
  crudInfoId: number
}

export interface CrudRoleCrudUpdateDto {
  crudRoleId: number
  crudInfoId: number
}

export type CrudRoleCrudQueryDto = PagedQuery

export interface CrudRoleUserDto {
  id: number
  roleId: number
  userId: number
  begDate?: string | null
  endDate?: string | null
  isDeleted: boolean
  creatorId: number
  creatorNic: string
  createTime: string
  deleterId: number | null
  deleterNic: string | null
  deleteTime: string | null
}

export interface CrudRoleUserCreateDto {
  roleId: number
  userId: number
  begDate?: string | null
  endDate?: string | null
}

export interface CrudRoleUserUpdateDto {
  roleId: number
  userId: number
  begDate?: string | null
  endDate?: string | null
}

export type CrudRoleUserQueryDto = PagedQuery

export interface DataRoleDto {
  id: number
  appsId: number
  parentId: number
  roleCode: string | null
  roleName: string
  displayName: string
  nameLtId: number
  names: Record<string, string>
  isActived: boolean
  sortIndex: number
  isSystem: boolean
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

export interface DataRoleCreateDto {
  appsId: number
  parentId: number
  roleCode: string | null
  names: Record<string, string>
  isActived: boolean
  sortIndex: number
  isSystem: boolean
  remark: string | null
}

export interface DataRoleUpdateDto {
  appsId: number
  parentId: number
  roleCode: string | null
  names: Record<string, string>
  isActived: boolean
  sortIndex: number
  isSystem: boolean
  remark: string | null
}

export interface DataRoleQueryDto extends PagedQuery {
  all?: boolean
}

export interface DataRoleUserDto {
  id: number
  roleId: number
  userId: number
  isDeleted: boolean
  creatorId: number
  creatorNic: string
  createTime: string
  deleterId: number | null
  deleterNic: string | null
  deleteTime: string | null
}

export interface DataRoleUserCreateDto {
  roleId: number
  userId: number
}

export interface DataRoleUserUpdateDto {
  roleId: number
  userId: number
}

export type DataRoleUserQueryDto = PagedQuery

export interface BaseRoleDto {
  id: number
  appsId: number | null
  roleCode: string | null
  roleName: string
  sortIndex: number | null
  isSystem: boolean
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

export interface BaseRoleCreateDto {
  appsId: number | null
  roleCode: string | null
  roleName: string
  sortIndex: number | null
  isSystem: boolean
  remark: string | null
}

export interface BaseRoleUpdateDto {
  appsId: number | null
  roleCode: string | null
  roleName: string
  sortIndex: number | null
  isSystem: boolean
  remark: string | null
}

export type BaseRoleQueryDto = PagedQuery
