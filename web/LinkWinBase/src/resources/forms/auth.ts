import { getLanguage } from '@shared/i18n/languageStore'
import type { IntegerInputValue } from '../formValues'
import { AppsMenuType, isAppsMenuType } from '@/types/Auth/AppsMenu'
import { FormValueError } from '../formValues'
import { nullableNumber, requiredNumber } from '../formValues'
import type { UserDto, UserGrant, UserCreateDto, UserUpdateDto } from '@/types/Auth/User'
import type { AppsInfoDto, AppsInfoCreateDto, AppsInfoUpdateDto } from '@/types/Auth/AppsInfo'
import type { DataInfoDto, DataInfoCreateDto, DataInfoUpdateDto } from '@/types/Auth/DataInfo'
import type { CrudInfoDto, CrudInfoCreateDto, CrudInfoUpdateDto } from '@/types/Auth/CrudInfo'
import type { CrudItemDto, CrudItemCreateDto, CrudItemUpdateDto } from '@/types/Auth/CrudItem'
import type { AppsMenuDto, AppsMenuCreateDto, AppsMenuUpdateDto } from '@/types/Auth/AppsMenu'
import type { CrudRoleDto, CrudRoleCreateDto, CrudRoleUpdateDto } from '@/types/Auth/CrudRole'
import type { DataRoleDto, DataRoleCreateDto, DataRoleUpdateDto } from '@/types/Auth/DataRole'
import type {
  DataRoleUserDto,
  DataRoleUserCreateDto,
  DataRoleUserUpdateDto
} from '@/types/Auth/DataRoleUser'

/** Auth 编辑状态与传输 DTO 分离，数字字段允许暂时清空。 */
export interface UserForm {
  language: number | null
  appIds?: number[]
  grants?: UserGrant[]
  employeeId?: number
  userName: string
  nickName: string
  password: string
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
    language: nullableNumber(values.language, getLanguage().reference.text('User.language')),
    userName: values.userName,
    nickName: values.nickName,
    password: values.password,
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
    language: nullableNumber(values.language, getLanguage().reference.text('User.language')),
    userName: values.userName,
    nickName: values.nickName,
    ...(values.password ? { password: values.password } : {}),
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
    sortIndex: nullableNumber(values.sortIndex, getLanguage().ui('Form.Sort'), 'int32'),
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
    sortIndex: nullableNumber(values.sortIndex, getLanguage().ui('Form.Sort'), 'int32'),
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
    appsId: requiredNumber(values.appsId, getLanguage().ui('Form.OwnerApp')),
    parentId: requiredNumber(values.parentId, getLanguage().reference.text('AppsMenu.parentId')),
    names: values.names,
    dataCode: values.dataCode,
    dataType: requiredNumber(
      values.dataType,
      getLanguage().reference.text('DataInfo.dataType'),
      'int32'
    ),
    sortIndex: requiredNumber(values.sortIndex, getLanguage().ui('Form.Sort'), 'int32'),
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
    appsId: requiredNumber(values.appsId, getLanguage().ui('Form.OwnerApp')),
    parentId: requiredNumber(values.parentId, getLanguage().reference.text('AppsMenu.parentId')),
    names: values.names,
    crudCode: values.crudCode,
    dataInfoId: nullableNumber(
      values.dataInfoId,
      getLanguage().reference.text('CrudInfo.dataInfoId'),
      'int32'
    ),
    crudType: requiredNumber(
      values.crudType,
      getLanguage().reference.text('CrudInfo.crudType'),
      'int32'
    ),
    sortIndex: requiredNumber(values.sortIndex, getLanguage().ui('Form.Sort'), 'int32'),
    remark: values.remark
  }
}

export function crudInfoToUpdate(values: CrudInfoForm): CrudInfoUpdateDto {
  return {
    appsId: requiredNumber(values.appsId, getLanguage().ui('Form.OwnerApp')),
    parentId: requiredNumber(values.parentId, getLanguage().reference.text('AppsMenu.parentId')),
    names: values.names,
    crudCode: values.crudCode,
    dataInfoId: nullableNumber(
      values.dataInfoId,
      getLanguage().reference.text('CrudInfo.dataInfoId'),
      'int32'
    ),
    crudType: requiredNumber(
      values.crudType,
      getLanguage().reference.text('CrudInfo.crudType'),
      'int32'
    ),
    sortIndex: requiredNumber(values.sortIndex, getLanguage().ui('Form.Sort'), 'int32'),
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
    parentId: requiredNumber(values.parentId, getLanguage().reference.text('AppsMenu.parentId')),
    crudInfoId: requiredNumber(values.crudInfoId, getLanguage().ui('Form.OwnerFeature')),
    action: values.action.trim(),
    method: values.method,
    apiPath: values.apiPath,
    remark: values.remark
  }
}

export function crudItemToUpdate(values: CrudItemForm): CrudItemUpdateDto {
  return {
    parentId: requiredNumber(values.parentId, getLanguage().reference.text('AppsMenu.parentId')),
    crudInfoId: requiredNumber(values.crudInfoId, getLanguage().ui('Form.OwnerFeature')),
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
  isExpand: boolean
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
    isExpand: row?.isExpand ?? true,
    isHided: row?.isHided ?? false,
    allowAny: row?.allowAny ?? false,
    remark: row?.remark ?? ''
  }
}

export function appsMenuDefaultForParent(parentId: number): AppsMenuType {
  return parentId === 0 ? AppsMenuType.Directory : AppsMenuType.Menu
}

function requiredAppsMenuType(value: unknown): AppsMenuType {
  if (!isAppsMenuType(value))
    throw new FormValueError(getLanguage().reference.text('AppsMenu.SelectType'))
  return value
}

export function appsMenuToCreate(values: AppsMenuForm): AppsMenuCreateDto {
  return {
    appsId: nullableNumber(values.appsId, getLanguage().ui('Form.App')),
    crudInfoId: nullableNumber(values.crudInfoId, getLanguage().ui('Form.OwnerFeature')),
    parentId: requiredNumber(values.parentId, getLanguage().reference.text('AppsMenu.parentId')),
    menuCode: values.menuCode,
    names: values.names,
    menuType: requiredAppsMenuType(values.menuType),
    iconName: values.iconName,
    routePath: values.routePath,
    redirect: values.redirect,
    openType: values.openType,
    sortIndex: requiredNumber(values.sortIndex, getLanguage().ui('Form.Sort'), 'int32'),
    isExpand: values.isExpand,
    isHided: values.isHided,
    allowAny: values.allowAny,
    remark: values.remark
  }
}

export function appsMenuToUpdate(values: AppsMenuForm): AppsMenuUpdateDto {
  return {
    appsId: nullableNumber(values.appsId, getLanguage().ui('Form.App')),
    crudInfoId: nullableNumber(values.crudInfoId, getLanguage().ui('Form.OwnerFeature')),
    parentId: requiredNumber(values.parentId, getLanguage().reference.text('AppsMenu.parentId')),
    menuCode: values.menuCode,
    names: values.names,
    menuType: requiredAppsMenuType(values.menuType),
    iconName: values.iconName,
    routePath: values.routePath,
    redirect: values.redirect,
    openType: values.openType,
    sortIndex: requiredNumber(values.sortIndex, getLanguage().ui('Form.Sort'), 'int32'),
    isExpand: values.isExpand,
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
    appsId: requiredNumber(values.appsId, getLanguage().ui('Form.OwnerApp')),
    parentId: requiredNumber(values.parentId, getLanguage().reference.text('AppsMenu.parentId')),
    roleCode: values.roleCode,
    names: { ...values.names },
    isActived: values.isActived,
    sortIndex: requiredNumber(values.sortIndex, getLanguage().ui('Form.Sort'), 'int32'),
    isSystem: values.isSystem,
    remark: values.remark
  }
}

export function crudRoleToUpdate(values: CrudRoleForm): CrudRoleUpdateDto {
  return {
    appsId: requiredNumber(values.appsId, getLanguage().ui('Form.OwnerApp')),
    parentId: requiredNumber(values.parentId, getLanguage().reference.text('AppsMenu.parentId')),
    roleCode: values.roleCode,
    names: { ...values.names },
    isActived: values.isActived,
    sortIndex: requiredNumber(values.sortIndex, getLanguage().ui('Form.Sort'), 'int32'),
    isSystem: values.isSystem,
    remark: values.remark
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
    appsId: requiredNumber(values.appsId, getLanguage().ui('Form.OwnerApp')),
    parentId: requiredNumber(values.parentId, getLanguage().reference.text('AppsMenu.parentId')),
    roleCode: values.roleCode,
    names: { ...values.names },
    isActived: values.isActived,
    sortIndex: requiredNumber(values.sortIndex, getLanguage().ui('Form.Sort'), 'int32'),
    isSystem: values.isSystem,
    remark: values.remark
  }
}

export function dataRoleToUpdate(values: DataRoleForm): DataRoleUpdateDto {
  return {
    appsId: requiredNumber(values.appsId, getLanguage().ui('Form.OwnerApp')),
    parentId: requiredNumber(values.parentId, getLanguage().reference.text('AppsMenu.parentId')),
    roleCode: values.roleCode,
    names: { ...values.names },
    isActived: values.isActived,
    sortIndex: requiredNumber(values.sortIndex, getLanguage().ui('Form.Sort'), 'int32'),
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
    roleId: requiredNumber(values.roleId, getLanguage().ui('Form.Role')),
    userId: requiredNumber(values.userId, getLanguage().ui('Form.User'))
  }
}

export function dataRoleUserToUpdate(values: DataRoleUserForm): DataRoleUserUpdateDto {
  return {
    roleId: requiredNumber(values.roleId, getLanguage().ui('Form.Role')),
    userId: requiredNumber(values.userId, getLanguage().ui('Form.User'))
  }
}
