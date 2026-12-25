import type { IntegerInputValue } from '../formValues'
import { AppsMenuType, isAppsMenuType } from '@/types/auth'
import { FormValueError } from '../formValues'
import { nullableNumber, requiredNumber } from '../formValues'
import type {
  UserDto,
  UserGrant,
  UserCreateDto,
  UserUpdateDto,
  AppsInfoDto,
  AppsInfoCreateDto,
  AppsInfoUpdateDto,
  AppsUserDto,
  AppsUserCreateDto,
  AppsUserUpdateDto,
  DataInfoDto,
  DataInfoCreateDto,
  DataInfoUpdateDto,
  CrudInfoDto,
  CrudInfoCreateDto,
  CrudInfoUpdateDto,
  CrudItemDto,
  CrudItemCreateDto,
  CrudItemUpdateDto,
  AppsMenuDto,
  AppsMenuCreateDto,
  AppsMenuUpdateDto,
  CrudRoleDto,
  CrudRoleCreateDto,
  CrudRoleUpdateDto,
  CrudRoleCrudDto,
  CrudRoleCrudCreateDto,
  CrudRoleCrudUpdateDto,
  CrudRoleUserDto,
  CrudRoleUserCreateDto,
  CrudRoleUserUpdateDto,
  DataRoleDto,
  DataRoleCreateDto,
  DataRoleUpdateDto,
  DataRoleUserDto,
  DataRoleUserCreateDto,
  DataRoleUserUpdateDto,
  BaseRoleDto,
  BaseRoleCreateDto,
  BaseRoleUpdateDto
} from '@/types/auth'

/** Auth 编辑状态与传输 DTO 分离，数字字段允许暂时清空。 */
export interface UserForm {
  language: number | null
  appIds?: number[]
  grants?: UserGrant[]
  employeeId?: number
  userName: string
  nickName: string
  password: string
  avatar: string
  phone: string
  email: string
  isAdmin: boolean
  isActived: boolean
  remark: string
}

export function userToForm(row?: UserDto): UserForm {
  return {
    ...(row?.employeeId !== undefined ? { employeeId: row.employeeId } : {}),
    language: row?.language ?? null,
    userName: row?.userName ?? '',
    nickName: row?.nickName ?? '',
    password: '',
    avatar: row?.avatar ?? '',
    phone: row?.phone ?? '',
    email: row?.email ?? '',
    isAdmin: row?.isAdmin ?? false,
    isActived: row?.isActived ?? true,
    remark: row?.remark ?? ''
  }
}

export function userToCreate(values: UserForm): UserCreateDto {
  return {
    ...(values.employeeId !== undefined ? { employeeId: values.employeeId } : {}),
    ...(values.grants !== undefined ? { grants: values.grants } : {}),
    ...(values.appIds !== undefined ? { appIds: values.appIds } : {}),
    language: nullableNumber(values.language, '默认语言'),
    userName: values.userName,
    nickName: values.nickName,
    password: values.password,
    avatar: values.avatar,
    phone: values.phone,
    email: values.email?.trim() ?? '',
    isAdmin: values.isAdmin,
    isActived: values.isActived,
    remark: values.remark
  }
}

export function userToUpdate(values: UserForm): UserUpdateDto {
  return {
    ...(values.employeeId !== undefined ? { employeeId: values.employeeId } : {}),
    ...(values.grants !== undefined ? { grants: values.grants } : {}),
    ...(values.appIds !== undefined ? { appIds: values.appIds } : {}),
    language: nullableNumber(values.language, '默认语言'),
    userName: values.userName,
    nickName: values.nickName,
    ...(values.password ? { password: values.password } : {}),
    avatar: values.avatar,
    phone: values.phone,
    email: values.email?.trim() ?? '',
    isAdmin: values.isAdmin,
    isActived: values.isActived,
    remark: values.remark
  }
}

export interface AppsInfoForm {
  appsCode: string
  names: Record<string, string>
  appKey: string
  appSecret: string
  webUrl: string
  sortIndex: IntegerInputValue
  remark: string
}

export function appsInfoToForm(row?: AppsInfoDto): AppsInfoForm {
  return {
    appsCode: row?.appsCode ?? '',
    names: { ...row?.names },
    appKey: row?.appKey ?? '',
    appSecret: row?.appSecret ?? '',
    webUrl: row?.webUrl ?? '',
    sortIndex: row?.sortIndex ?? null,
    remark: row?.remark ?? ''
  }
}

export function appsInfoToCreate(values: AppsInfoForm): AppsInfoCreateDto {
  return {
    appsCode: values.appsCode,
    names: values.names,
    appKey: values.appKey,
    appSecret: values.appSecret,
    webUrl: values.webUrl.trim() || null,
    sortIndex: nullableNumber(values.sortIndex, '排序', 'int32'),
    remark: values.remark
  }
}

export function appsInfoToUpdate(values: AppsInfoForm): AppsInfoUpdateDto {
  return {
    appsCode: values.appsCode,
    names: values.names,
    appKey: values.appKey,
    appSecret: values.appSecret,
    webUrl: values.webUrl.trim() || null,
    sortIndex: nullableNumber(values.sortIndex, '排序', 'int32'),
    remark: values.remark
  }
}

export interface AppsUserForm {
  appsId: number | null
  userId: number | null
  isAdmin: boolean
  remark: string
}

export function appsUserToForm(row?: AppsUserDto): AppsUserForm {
  return {
    appsId: row?.appsId ?? null,
    userId: row?.userId ?? null,
    isAdmin: row?.isAdmin ?? false,
    remark: row?.remark ?? ''
  }
}

export function appsUserToCreate(values: AppsUserForm): AppsUserCreateDto {
  return {
    appsId: nullableNumber(values.appsId, '所属应用'),
    userId: nullableNumber(values.userId, '用户'),
    isAdmin: values.isAdmin,
    remark: values.remark
  }
}

export function appsUserToUpdate(values: AppsUserForm): AppsUserUpdateDto {
  return {
    appsId: nullableNumber(values.appsId, '所属应用'),
    userId: nullableNumber(values.userId, '用户'),
    isAdmin: values.isAdmin,
    remark: values.remark
  }
}

export interface DataInfoForm {
  appsId: number | null
  parentId: number | null | undefined
  names: Record<string, string>
  dataCode: string
  dataType: number
  sortIndex: IntegerInputValue
  remark: string
}

export function dataInfoToForm(row?: DataInfoDto): DataInfoForm {
  return {
    appsId: row?.appsId ?? null,
    parentId: row?.parentId ?? 0,
    names: { ...row?.names },
    dataCode: row?.dataCode ?? '',
    dataType: row?.dataType ?? 1,
    sortIndex: row?.sortIndex ?? 0,
    remark: row?.remark ?? ''
  }
}

export function dataInfoToCreate(values: DataInfoForm): DataInfoCreateDto {
  return {
    appsId: requiredNumber(values.appsId, '所属应用'),
    parentId: requiredNumber(values.parentId, '上级'),
    names: values.names,
    dataCode: values.dataCode,
    dataType: requiredNumber(values.dataType, '资源类型', 'int32'),
    sortIndex: requiredNumber(values.sortIndex, '排序', 'int32'),
    remark: values.remark
  }
}

export function dataInfoToUpdate(values: DataInfoForm): DataInfoUpdateDto {
  return dataInfoToCreate(values)
}

export interface CrudInfoForm {
  dataInfoId: number | null
  appsId: number | null
  parentId: number | null | undefined
  names: Record<string, string>
  crudCode: string
  crudType: number
  sortIndex: IntegerInputValue
  remark: string
}

export function crudInfoToForm(row?: CrudInfoDto): CrudInfoForm {
  return {
    appsId: row?.appsId ?? null,
    parentId: row?.parentId ?? 0,
    names: { ...row?.names },
    crudCode: row?.crudCode ?? '',
    dataInfoId: row?.dataInfoId || null,
    crudType: row?.crudType ?? 2,
    sortIndex: row?.sortIndex ?? 0,
    remark: row?.remark ?? ''
  }
}

export function crudInfoToCreate(values: CrudInfoForm): CrudInfoCreateDto {
  return {
    appsId: requiredNumber(values.appsId, '所属应用'),
    parentId: requiredNumber(values.parentId, '上级'),
    names: values.names,
    crudCode: values.crudCode,
    dataInfoId: nullableNumber(values.dataInfoId, '数据资源', 'int32'),
    crudType: requiredNumber(values.crudType, '功能类型', 'int32'),
    sortIndex: requiredNumber(values.sortIndex, '排序', 'int32'),
    remark: values.remark
  }
}

export function crudInfoToUpdate(values: CrudInfoForm): CrudInfoUpdateDto {
  return {
    appsId: requiredNumber(values.appsId, '所属应用'),
    parentId: requiredNumber(values.parentId, '上级'),
    names: values.names,
    crudCode: values.crudCode,
    dataInfoId: nullableNumber(values.dataInfoId, '数据资源', 'int32'),
    crudType: requiredNumber(values.crudType, '功能类型', 'int32'),
    sortIndex: requiredNumber(values.sortIndex, '排序', 'int32'),
    remark: values.remark
  }
}

export interface CrudItemForm {
  crudInfoId: number | null
  parentId: number | null | undefined
  action: string
  method: string
  apiPath: string
  remark: string
}

export function crudItemToForm(row?: CrudItemDto): CrudItemForm {
  return {
    crudInfoId: row?.crudInfoId ?? null,
    parentId: row?.parentId ?? 0,
    action: row?.action ?? '',
    method: row?.method ?? '',
    apiPath: row?.apiPath ?? '',
    remark: row?.remark ?? ''
  }
}

export function crudItemToCreate(values: CrudItemForm): CrudItemCreateDto {
  return {
    parentId: requiredNumber(values.parentId, '上级'),
    crudInfoId: requiredNumber(values.crudInfoId, '所属功能'),
    action: values.action.trim(),
    method: values.method,
    apiPath: values.apiPath,
    remark: values.remark
  }
}

export function crudItemToUpdate(values: CrudItemForm): CrudItemUpdateDto {
  return {
    parentId: requiredNumber(values.parentId, '上级'),
    crudInfoId: requiredNumber(values.crudInfoId, '所属功能'),
    action: values.action.trim(),
    method: values.method,
    apiPath: values.apiPath,
    remark: values.remark
  }
}

export interface AppsMenuForm {
  appsId: number | null
  crudInfoId: number | null
  parentId: number | null | undefined
  menuCode: string
  names: Record<string, string>
  menuType: AppsMenuType | undefined
  iconName: string
  routePath: string
  redirect: string
  openType: boolean | null
  sortIndex: IntegerInputValue
  isHided: boolean
  allowAny: boolean
  remark: string
}

export function appsMenuToForm(row?: AppsMenuDto): AppsMenuForm {
  return {
    appsId: row?.appsId ?? null,
    crudInfoId: row?.crudInfoId ?? null,
    parentId: row?.parentId ?? 0,
    menuCode: row?.menuCode ?? '',
    names: { ...row?.names },
    // 编辑非法历史值必须重选，不能按层级静默修复。
    menuType: row
      ? isAppsMenuType(row.menuType)
        ? row.menuType
        : undefined
      : AppsMenuType.Directory,
    iconName: row?.iconName ?? '',
    routePath: row?.routePath ?? '',
    redirect: row?.redirect ?? '',
    openType: row ? row.openType : false,
    sortIndex: row?.sortIndex ?? 0,
    isHided: row?.isHided ?? false,
    allowAny: row?.allowAny ?? false,
    remark: row?.remark ?? ''
  }
}

export function appsMenuDefaultForParent(parentId: number): AppsMenuType {
  return parentId === 0 ? AppsMenuType.Directory : AppsMenuType.Menu
}

function requiredAppsMenuType(value: unknown): AppsMenuType {
  if (!isAppsMenuType(value)) throw new FormValueError('请选择菜单类型')
  return value
}

export function appsMenuToCreate(values: AppsMenuForm): AppsMenuCreateDto {
  return {
    appsId: nullableNumber(values.appsId, '应用'),
    crudInfoId: nullableNumber(values.crudInfoId, '所属功能'),
    parentId: requiredNumber(values.parentId, '上级'),
    menuCode: values.menuCode,
    names: values.names,
    menuType: requiredAppsMenuType(values.menuType),
    iconName: values.iconName,
    routePath: values.routePath,
    redirect: values.redirect,
    openType: values.openType,
    sortIndex: requiredNumber(values.sortIndex, '排序', 'int32'),
    isHided: values.isHided,
    allowAny: values.allowAny,
    remark: values.remark
  }
}

export function appsMenuToUpdate(values: AppsMenuForm): AppsMenuUpdateDto {
  return {
    appsId: nullableNumber(values.appsId, '应用'),
    crudInfoId: nullableNumber(values.crudInfoId, '所属功能'),
    parentId: requiredNumber(values.parentId, '上级'),
    menuCode: values.menuCode,
    names: values.names,
    menuType: requiredAppsMenuType(values.menuType),
    iconName: values.iconName,
    routePath: values.routePath,
    redirect: values.redirect,
    openType: values.openType,
    sortIndex: requiredNumber(values.sortIndex, '排序', 'int32'),
    isHided: values.isHided,
    allowAny: values.allowAny,
    remark: values.remark
  }
}

export interface CrudRoleForm {
  appsId: number | null
  parentId: number | null | undefined
  roleCode: string
  names: Record<string, string>
  isActived: boolean
  sortIndex: IntegerInputValue
  isSystem: boolean
  remark: string
}

export function crudRoleToForm(row?: CrudRoleDto): CrudRoleForm {
  return {
    appsId: row?.appsId ?? null,
    parentId: row?.parentId ?? 0,
    roleCode: row?.roleCode ?? '',
    names: { ...row?.names },
    isActived: row?.isActived ?? true,
    sortIndex: row?.sortIndex ?? 0,
    isSystem: row?.isSystem ?? false,
    remark: row?.remark ?? ''
  }
}

export function crudRoleToCreate(values: CrudRoleForm): CrudRoleCreateDto {
  return {
    appsId: requiredNumber(values.appsId, '所属应用'),
    parentId: requiredNumber(values.parentId, '上级'),
    roleCode: values.roleCode,
    names: { ...values.names },
    isActived: values.isActived,
    sortIndex: requiredNumber(values.sortIndex, '排序', 'int32'),
    isSystem: values.isSystem,
    remark: values.remark
  }
}

export function crudRoleToUpdate(values: CrudRoleForm): CrudRoleUpdateDto {
  return {
    appsId: requiredNumber(values.appsId, '所属应用'),
    parentId: requiredNumber(values.parentId, '上级'),
    roleCode: values.roleCode,
    names: { ...values.names },
    isActived: values.isActived,
    sortIndex: requiredNumber(values.sortIndex, '排序', 'int32'),
    isSystem: values.isSystem,
    remark: values.remark
  }
}

export interface CrudRoleCrudForm {
  crudRoleId: number | null
  crudInfoId: number | null
}

export function crudRoleCrudToForm(row?: CrudRoleCrudDto): CrudRoleCrudForm {
  return {
    crudRoleId: row?.crudRoleId ?? null,
    crudInfoId: row?.crudInfoId ?? null
  }
}

export function crudRoleCrudToCreate(values: CrudRoleCrudForm): CrudRoleCrudCreateDto {
  return {
    crudRoleId: requiredNumber(values.crudRoleId, '功能角色'),
    crudInfoId: requiredNumber(values.crudInfoId, '功能')
  }
}

export function crudRoleCrudToUpdate(values: CrudRoleCrudForm): CrudRoleCrudUpdateDto {
  return {
    crudRoleId: requiredNumber(values.crudRoleId, '功能角色'),
    crudInfoId: requiredNumber(values.crudInfoId, '功能')
  }
}

export interface CrudRoleUserForm {
  begDate?: string
  endDate?: string
  roleId: number | null
  userId: number | null
}

export function crudRoleUserToForm(row?: CrudRoleUserDto): CrudRoleUserForm {
  return {
    // 新增必须主动选择；编辑保留包括 0 在内的历史关联编号。
    ...(row
      ? { begDate: row.begDate?.slice(0, 10) ?? '', endDate: row.endDate?.slice(0, 10) ?? '' }
      : {}),
    roleId: row?.roleId ?? null,
    userId: row?.userId ?? null
  }
}

export function crudRoleUserToCreate(values: CrudRoleUserForm): CrudRoleUserCreateDto {
  return {
    ...(values.begDate !== undefined ? { begDate: values.begDate || null } : {}),
    ...(values.endDate !== undefined ? { endDate: values.endDate || null } : {}),
    roleId: requiredNumber(values.roleId, '角色'),
    userId: requiredNumber(values.userId, '用户')
  }
}

export function crudRoleUserToUpdate(values: CrudRoleUserForm): CrudRoleUserUpdateDto {
  return {
    ...(values.begDate !== undefined ? { begDate: values.begDate || null } : {}),
    ...(values.endDate !== undefined ? { endDate: values.endDate || null } : {}),
    roleId: requiredNumber(values.roleId, '角色'),
    userId: requiredNumber(values.userId, '用户')
  }
}

export interface DataRoleForm {
  appsId: number | null
  parentId: number | null | undefined
  roleCode: string
  names: Record<string, string>
  isActived: boolean
  sortIndex: IntegerInputValue
  isSystem: boolean
  remark: string
}

export function dataRoleToForm(row?: DataRoleDto): DataRoleForm {
  return {
    appsId: row?.appsId ?? null,
    parentId: row?.parentId ?? 0,
    roleCode: row?.roleCode ?? '',
    names: { ...row?.names },
    isActived: row?.isActived ?? true,
    sortIndex: row?.sortIndex ?? 0,
    isSystem: row?.isSystem ?? false,
    remark: row?.remark ?? ''
  }
}

export function dataRoleToCreate(values: DataRoleForm): DataRoleCreateDto {
  return {
    appsId: requiredNumber(values.appsId, '所属应用'),
    parentId: requiredNumber(values.parentId, '上级'),
    roleCode: values.roleCode,
    names: { ...values.names },
    isActived: values.isActived,
    sortIndex: requiredNumber(values.sortIndex, '排序', 'int32'),
    isSystem: values.isSystem,
    remark: values.remark
  }
}

export function dataRoleToUpdate(values: DataRoleForm): DataRoleUpdateDto {
  return {
    appsId: requiredNumber(values.appsId, '所属应用'),
    parentId: requiredNumber(values.parentId, '上级'),
    roleCode: values.roleCode,
    names: { ...values.names },
    isActived: values.isActived,
    sortIndex: requiredNumber(values.sortIndex, '排序', 'int32'),
    isSystem: values.isSystem,
    remark: values.remark
  }
}

export interface DataRoleUserForm {
  roleId: number | null
  userId: number | null
}

export function dataRoleUserToForm(row?: DataRoleUserDto): DataRoleUserForm {
  return {
    // 新增必须主动选择；编辑保留包括 0 在内的历史关联编号。
    roleId: row?.roleId ?? null,
    userId: row?.userId ?? null
  }
}

export function dataRoleUserToCreate(values: DataRoleUserForm): DataRoleUserCreateDto {
  return {
    roleId: requiredNumber(values.roleId, '角色'),
    userId: requiredNumber(values.userId, '用户')
  }
}

export function dataRoleUserToUpdate(values: DataRoleUserForm): DataRoleUserUpdateDto {
  return {
    roleId: requiredNumber(values.roleId, '角色'),
    userId: requiredNumber(values.userId, '用户')
  }
}

export interface BaseRoleForm {
  appsId: number | null
  roleCode: string
  roleName: string
  sortIndex: IntegerInputValue
  isSystem: boolean
  remark: string
}

export function baseRoleToForm(row?: BaseRoleDto): BaseRoleForm {
  return {
    appsId: row?.appsId ?? null,
    roleCode: row?.roleCode ?? '',
    roleName: row?.roleName ?? '',
    sortIndex: row?.sortIndex ?? null,
    isSystem: row?.isSystem ?? false,
    remark: row?.remark ?? ''
  }
}

export function baseRoleToCreate(values: BaseRoleForm): BaseRoleCreateDto {
  return {
    appsId: nullableNumber(values.appsId, '应用'),
    roleCode: values.roleCode,
    roleName: values.roleName,
    sortIndex: nullableNumber(values.sortIndex, '排序', 'int32'),
    isSystem: values.isSystem,
    remark: values.remark
  }
}

export function baseRoleToUpdate(values: BaseRoleForm): BaseRoleUpdateDto {
  return baseRoleToCreate(values)
}
