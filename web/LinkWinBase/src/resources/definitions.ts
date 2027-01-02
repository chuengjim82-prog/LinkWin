import { getLanguage } from '@shared/i18n/languageStore'
import type { CodexDto, CodexInput } from '@/types/Basc/Codex'
import { fieldsFor } from './fields'
import * as codex from './forms/Basc/Codex'
import type { ResourceDef } from './types'
import * as authForms from './forms/auth'
import * as unitForms from './forms/unit'
import * as companyForms from './forms/Basc/Company'
import * as countryForms from './forms/Basc/Country'
import * as cityForms from './forms/Basc/City'
import * as currencyForms from './forms/Basc/Currency'
import * as projectForms from './forms/Bzss/Project'
import { userApi } from '@/api/Auth/User'
import { appsInfoApi } from '@/api/Auth/AppsInfo'
import { dataInfoApi } from '@/api/Auth/DataInfo'
import { crudInfoApi } from '@/api/Auth/CrudInfo'
import { crudItemApi } from '@/api/Auth/CrudItem'
import { appsMenuApi } from '@/api/Auth/AppsMenu'
import { crudRoleApi } from '@/api/Auth/CrudRole'
import { dataRoleApi } from '@/api/Auth/DataRole'
import { dataRoleUserApi } from '@/api/Auth/DataRoleUser'
import { companyApi } from '@/api/Basc/Company'
import { countryApi } from '@/api/Basc/Country'
import { cityApi } from '@/api/Basc/City'
import { currencyApi } from '@/api/Basc/Currency'
import { codexApi } from '@/api/Basc/Codex'
import { projectApi } from '@/api/Bzss/Project'
import { departmentApi } from '@/api/Auth/Department'
import { employeeApi } from '@/api/Auth/Employee'
import type { UserDto, UserCreateDto, UserUpdateDto } from '@/types/Auth/User'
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
import type {
  DepartmentDto,
  DepartmentCreateDto,
  DepartmentUpdateDto
} from '@/types/Auth/Department'
import type { EmployeeDto, EmployeeCreateDto, EmployeeUpdateDto } from '@/types/Auth/Employee'
import type { CompanyDto, CompanyCreateDto, CompanyUpdateDto } from '@/types/Basc/Company'
import type { CountryDto, CountryCreateDto, CountryUpdateDto } from '@/types/Basc/Country'
import type { CityDto, CityCreateDto, CityUpdateDto } from '@/types/Basc/City'
import type { CurrencyDto, CurrencyCreateDto, CurrencyUpdateDto } from '@/types/Basc/Currency'
import type { ProjectDto, ProjectCreateDto, ProjectUpdateDto } from '@/types/Bzss/Project'

const userFields = fieldsFor<UserDto, authForms.UserForm>()
export const userResource = {
  path: '/auth/user',
  title: '用户',
  api: userApi,
  relations: { languageName: (row) => row.languageName },
  readOnlyReason: (row) =>
    row.userName.trim().toLowerCase() === 'admin'
      ? getLanguage().reference.text('User.ReadOnly')
      : undefined,
  load: (page, size, keyword) => userApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: authForms.userToForm,
  toCreate: authForms.userToCreate,
  toUpdate: authForms.userToUpdate,
  fields: [
    userFields.id,
    userFields.form(
      'userName',
      '用户名',
      { kind: 'string', required: true, table: true },
      (row) => row.userName
    ),
    userFields.form(
      'nickName',
      '昵称',
      { kind: 'string', required: true, table: true },
      (row) => row.nickName
    ),
    userFields.form(
      'password',
      '密码',
      { kind: 'password', required: true, table: false },
      () => undefined
    ),
    userFields.form('phone', '电话', { kind: 'string', table: true }, (row) => row.phone),
    userFields.form('email', '邮箱', { kind: 'string', table: true }, (row) => row.email),
    userFields.form(
      'language',
      '默认语言',
      {
        kind: 'number',
        numberKind: 'safeInteger',
        formControl: 'language',
        nullable: true,
        table: true
      },
      (row) => row.language
    ),
    userFields.form('isAdmin', '管理员', { kind: 'bool', table: true }, (row) => row.isAdmin),
    userFields.form('isActived', '启用', { kind: 'bool', table: true }, (row) => row.isActived),
    userFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<UserDto, authForms.UserForm, UserCreateDto, UserUpdateDto>

const appsInfoFields = fieldsFor<AppsInfoDto, authForms.AppsInfoForm>()
export const appsInfoResource = {
  path: '/auth/apps-info',
  title: '应用',
  api: appsInfoApi,
  load: (page, size, keyword) => appsInfoApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: authForms.appsInfoToForm,
  toCreate: authForms.appsInfoToCreate,
  toUpdate: authForms.appsInfoToUpdate,
  fields: [
    appsInfoFields.id,
    appsInfoFields.form(
      'appsCode',
      '应用编码',
      { kind: 'string', table: true },
      (row) => row.appsCode
    ),
    appsInfoFields.form(
      'names',
      '应用名称',
      { kind: 'multiLang', table: true, maxLength: 200 },
      (row) => row.names
    ),
    appsInfoFields.form(
      'appKey',
      'AppKey',
      { kind: 'string', required: true, table: true },
      (row) => row.appKey
    ),
    appsInfoFields.form(
      'appSecret',
      '密钥',
      { kind: 'password', required: true, table: false },
      (row) => row.appSecret
    ),
    appsInfoFields.form(
      'webUrl',
      '应用网址',
      { kind: 'string', table: true, maxLength: 250 },
      (row) => row.webUrl
    ),
    appsInfoFields.form(
      'sortIndex',
      '排序',
      { kind: 'number', numberKind: 'int32', table: true, nullable: true },
      (row) => row.sortIndex
    ),
    appsInfoFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<AppsInfoDto, authForms.AppsInfoForm, AppsInfoCreateDto, AppsInfoUpdateDto>

const dataInfoFields = fieldsFor<DataInfoDto, authForms.DataInfoForm>()
export const dataInfoResource = {
  path: '/auth/data-info',
  title: '数据资源',
  api: dataInfoApi,
  readOnlyReason: (row) =>
    row.isSystem ? getLanguage().reference.text('DataInfo.ReadOnly') : undefined,
  relations: { appsId: (row) => row.appsId },
  load: () => dataInfoApi.all(),
  toForm: authForms.dataInfoToForm,
  toCreate: authForms.dataInfoToCreate,
  toUpdate: authForms.dataInfoToUpdate,
  tree: {
    canParent: (row) => row.dataType === 1,
    nameField: 'names',
    labelFields: ['displayName'],
    searchNames: (row) => Object.values(row.names ?? {}),
    searchFields: ['displayName', 'dataCode', 'remark', 'creatorNic', 'updaterNic', 'deleterNic'],
    parentId: (row) => row.parentId,
    sortIndex: (row) => row.sortIndex,
    appId: (row) => row.appsId,
    form: {
      parentField: 'parentId',
      parentId: (values) => values.parentId,
      appField: 'appsId',
      appId: (values) => values.appsId,
      child: (values, parent) => ({
        ...values,
        dataType: 2,
        parentId: parent.id,
        appsId: parent.appsId
      })
    }
  },
  fields: [
    dataInfoFields.id,
    dataInfoFields.form(
      'appsId',
      '应用',
      {
        kind: 'number',
        numberKind: 'safeInteger',
        table: true,
        required: true,
        formControl: 'app'
      },
      (row) => row.appsId
    ),
    dataInfoFields.form(
      'parentId',
      '上级',
      { kind: 'number', numberKind: 'safeInteger', table: true },
      (row) => row.parentId
    ),
    dataInfoFields.form(
      'names',
      '资源名称',
      { kind: 'multiLang', table: true, maxLength: 200 },
      (row) => row.names
    ),
    dataInfoFields.form(
      'dataCode',
      '资源编码',
      { kind: 'string', required: true, table: true, maxLength: 50 },
      (row) => row.dataCode
    ),
    dataInfoFields.form(
      'dataType',
      '资源类型',
      { kind: 'number', required: true, formControl: 'dataType', numberKind: 'int32', table: true },
      (row) => row.dataType
    ),
    dataInfoFields.form(
      'sortIndex',
      '排序',
      { kind: 'number', numberKind: 'int32', table: true },
      (row) => row.sortIndex
    ),
    dataInfoFields.form(
      'remark',
      '备注',
      { kind: 'textarea', table: true, maxLength: 255 },
      (row) => row.remark
    )
  ]
} satisfies ResourceDef<DataInfoDto, authForms.DataInfoForm, DataInfoCreateDto, DataInfoUpdateDto>

const crudInfoFields = fieldsFor<CrudInfoDto, authForms.CrudInfoForm>()
export const crudInfoResource = {
  path: '/auth/crud-info',
  title: '功能',
  api: crudInfoApi,
  queryApps: true,
  createForApp: (appsId) => ({ ...authForms.crudInfoToForm(), appsId }),
  relations: { dataInfoId: (row) => row.dataInfoId || null, appsId: (row) => row.appsId },
  load: () => crudInfoApi.all(),
  toForm: authForms.crudInfoToForm,
  toCreate: authForms.crudInfoToCreate,
  toUpdate: authForms.crudInfoToUpdate,
  tree: {
    nameField: 'names',
    labelFields: ['crudName'],
    searchNames: (row) => Object.values(row.names ?? {}),
    searchFields: ['crudName', 'crudCode', 'remark', 'creatorNic', 'updaterNic', 'deleterNic'],
    parentId: (row) => row.parentId,
    sortIndex: (row) => row.sortIndex,
    appId: (row) => row.appsId,
    form: {
      parentField: 'parentId',
      parentId: (values) => values.parentId,
      appField: 'appsId',
      appId: (values) => values.appsId,
      child: (values, parent) => ({ ...values, parentId: parent.id, appsId: parent.appsId })
    }
  },
  fields: [
    crudInfoFields.id,
    crudInfoFields.form(
      'dataInfoId',
      '数据资源',
      {
        kind: 'number',
        numberKind: 'int32',
        nullable: true,
        formControl: 'dataInfoId',
        table: true
      },
      (row) => row.dataInfoId
    ),
    crudInfoFields.form(
      'appsId',
      '应用',
      {
        kind: 'number',
        numberKind: 'safeInteger',
        table: true,
        required: true,
        formControl: 'app'
      },
      (row) => row.appsId
    ),
    crudInfoFields.form(
      'parentId',
      '上级',
      { kind: 'number', numberKind: 'safeInteger', table: true },
      (row) => row.parentId
    ),
    crudInfoFields.form(
      'names',
      '功能名称',
      { kind: 'multiLang', table: true, maxLength: 200 },
      (row) => row.names
    ),
    crudInfoFields.form(
      'crudCode',
      '功能编码',
      { kind: 'string', required: true, table: true, maxLength: 50 },
      (row) => row.crudCode
    ),
    crudInfoFields.form(
      'crudType',
      '功能类型',
      { kind: 'number', formControl: 'crudType', numberKind: 'int32', table: true },
      (row) => row.crudType
    ),
    crudInfoFields.form(
      'sortIndex',
      '排序',
      { kind: 'number', numberKind: 'int32', table: true },
      (row) => row.sortIndex
    ),
    crudInfoFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<CrudInfoDto, authForms.CrudInfoForm, CrudInfoCreateDto, CrudInfoUpdateDto>

const crudItemFields = fieldsFor<CrudItemDto, authForms.CrudItemForm>()
export const crudItemResource = {
  path: '/auth/crud-item',
  title: '功能接口',
  api: crudItemApi,
  relations: { crudId: (row) => row.crudInfoId },
  load: () => crudItemApi.all(),
  toForm: authForms.crudItemToForm,
  toCreate: authForms.crudItemToCreate,
  toUpdate: authForms.crudItemToUpdate,
  tree: {
    nameField: 'apiPath',
    labelFields: ['method', 'apiPath'],
    searchFields: [
      'method',
      'action',
      'apiPath',
      'remark',
      'creatorNic',
      'updaterNic',
      'deleterNic'
    ],
    parentSearchFields: ['method', 'apiPath', 'id'],
    parentId: (row) => row.parentId,
    form: {
      parentField: 'parentId',
      parentId: (values) => values.parentId,
      child: (values, parent) => ({ ...values, parentId: parent.id })
    }
  },
  fields: [
    crudItemFields.id,
    crudItemFields.form(
      'crudInfoId',
      '功能',
      {
        kind: 'number',
        numberKind: 'safeInteger',
        table: true,
        required: true,
        formControl: 'crudInfo'
      },
      (row) => row.crudInfoId
    ),
    crudItemFields.form(
      'parentId',
      '上级',
      { kind: 'number', numberKind: 'safeInteger', table: true },
      (row) => row.parentId
    ),
    crudItemFields.form(
      'method',
      '方法',
      { kind: 'string', required: true, table: true, formControl: 'httpMethod' },
      (row) => row.method
    ),
    crudItemFields.form(
      'action',
      '业务动作',
      { kind: 'string', required: true, table: true, maxLength: 50 },
      (row) => row.action
    ),
    crudItemFields.form(
      'apiPath',
      '接口路径',
      { kind: 'string', table: true, required: true, maxLength: 255 },
      (row) => row.apiPath
    ),
    crudItemFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<CrudItemDto, authForms.CrudItemForm, CrudItemCreateDto, CrudItemUpdateDto>

const appsMenuFields = fieldsFor<AppsMenuDto, authForms.AppsMenuForm>()
export const appsMenuResource = {
  path: '/auth/apps-menu',
  title: '菜单',
  api: appsMenuApi,
  queryApps: true,
  relations: { crudId: (row) => row.crudInfoId, appsId: (row) => row.appsId },
  load: () => appsMenuApi.all(),
  toForm: authForms.appsMenuToForm,
  toCreate: authForms.appsMenuToCreate,
  toUpdate: authForms.appsMenuToUpdate,
  tree: {
    defaultCollapsed: true,
    loadSaved: appsMenuApi.detail,
    nameField: 'names',
    labelFields: ['menuName'],
    searchNames: (row) => Object.values(row.names ?? {}),
    searchFields: [
      'menuCode',
      'menuName',
      'iconName',
      'routePath',
      'redirect',
      'remark',
      'creatorNic',
      'updaterNic',
      'deleterNic'
    ],
    parentId: (row) => row.parentId,
    sortIndex: (row) => row.sortIndex,
    appId: (row) => row.appsId,
    form: {
      parentField: 'parentId',
      parentId: (values) => values.parentId,
      appField: 'appsId',
      appId: (values) => values.appsId,
      child: (values, parent) => ({
        ...values,
        parentId: parent.id,
        appsId: parent.appsId,
        menuType: authForms.appsMenuDefaultForParent(parent.id)
      }),
      defaultFromParent: { field: 'menuType', value: authForms.appsMenuDefaultForParent }
    }
  },
  fields: [
    appsMenuFields.id,
    appsMenuFields.form(
      'appsId',
      '应用',
      {
        kind: 'number',
        numberKind: 'safeInteger',
        table: true,
        nullable: true,
        formControl: 'app'
      },
      (row) => row.appsId
    ),
    appsMenuFields.form(
      'crudInfoId',
      '功能',
      {
        kind: 'number',
        numberKind: 'safeInteger',
        table: true,
        nullable: true,
        formControl: 'crudInfo'
      },
      (row) => row.crudInfoId
    ),
    appsMenuFields.form(
      'parentId',
      '上级',
      { kind: 'number', numberKind: 'safeInteger', table: true },
      (row) => row.parentId
    ),
    appsMenuFields.form(
      'menuCode',
      '菜单编码',
      { kind: 'string', required: true, table: true },
      (row) => row.menuCode
    ),
    appsMenuFields.form(
      'names',
      '菜单名称',
      { kind: 'multiLang', table: true, maxLength: 200 },
      (row) => row.names
    ),
    appsMenuFields.form(
      'menuType',
      '菜单类型',
      { kind: 'string', required: true, table: true, formControl: 'menuType' },
      (row) => row.menuType
    ),
    appsMenuFields.form(
      'iconName',
      '图标',
      { kind: 'icon', required: true, table: true },
      (row) => row.iconName
    ),
    appsMenuFields.form(
      'routePath',
      '路由',
      { kind: 'string', table: true },
      (row) => row.routePath
    ),
    appsMenuFields.form(
      'redirect',
      '重定向',
      { kind: 'string', table: true },
      (row) => row.redirect
    ),
    appsMenuFields.form(
      'sortIndex',
      '排序',
      { kind: 'number', numberKind: 'int32', table: true },
      (row) => row.sortIndex
    ),
    appsMenuFields.form(
      'isExpand',
      '是否展开',
      { kind: 'bool', table: true },
      (row) => row.isExpand ?? true
    ),
    appsMenuFields.form('isHided', '隐藏', { kind: 'bool', table: true }, (row) => row.isHided),
    appsMenuFields.form(
      'allowAny',
      '匿名访问',
      { kind: 'bool', table: true },
      (row) => row.allowAny
    ),
    appsMenuFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<AppsMenuDto, authForms.AppsMenuForm, AppsMenuCreateDto, AppsMenuUpdateDto>

const crudRoleFields = fieldsFor<CrudRoleDto, authForms.CrudRoleForm>()
export const crudRoleResource = {
  path: '/auth/crud-role',
  title: '功能角色',
  api: crudRoleApi,
  queryApps: true,
  createForApp: (appsId) => ({ ...authForms.crudRoleToForm(), appsId }),
  relations: { appsId: (row) => row.appsId },
  load: () => crudRoleApi.all(),
  readOnlyReason: (row) =>
    row.roleCode?.toLowerCase() === 'system.admin'
      ? getLanguage().reference.text('CrudRole.AdminOnly')
      : undefined,
  toForm: authForms.crudRoleToForm,
  toCreate: authForms.crudRoleToCreate,
  toUpdate: authForms.crudRoleToUpdate,
  tree: {
    nameField: 'names',
    labelFields: ['roleName'],
    searchNames: (row) => Object.values(row.names ?? {}),
    appId: (row) => row.appsId,
    searchFields: ['roleCode', 'roleName', 'remark', 'creatorNic', 'updaterNic', 'deleterNic'],
    parentSearchFields: ['roleName', 'roleCode', 'id'],
    parentId: (row) => row.parentId,
    sortIndex: (row) => row.sortIndex,
    form: {
      parentField: 'parentId',
      appField: 'appsId',
      appId: (values) => values.appsId,
      parentId: (values) => values.parentId,
      child: (values, parent) => ({ ...values, appsId: parent.appsId, parentId: parent.id })
    }
  },
  fields: [
    crudRoleFields.form(
      'appsId',
      '应用',
      {
        kind: 'number',
        numberKind: 'safeInteger',
        table: true,
        required: true,
        formControl: 'app'
      },
      (row) => row.appsId
    ),
    crudRoleFields.form('isActived', '启用', { kind: 'bool', table: true }, (row) => row.isActived),
    crudRoleFields.id,
    crudRoleFields.form(
      'parentId',
      '上级',
      { kind: 'number', numberKind: 'safeInteger', table: true },
      (row) => row.parentId
    ),
    crudRoleFields.form(
      'roleCode',
      '角色编码',
      { kind: 'string', required: true, table: true },
      (row) => row.roleCode
    ),
    crudRoleFields.form(
      'names',
      '角色名称',
      { kind: 'multiLang', table: true, maxLength: 200 },
      (row) => row.names
    ),
    crudRoleFields.form(
      'sortIndex',
      '排序',
      { kind: 'number', numberKind: 'int32', table: true },
      (row) => row.sortIndex
    ),
    crudRoleFields.form(
      'isSystem',
      '系统角色',
      { kind: 'bool', table: true },
      (row) => row.isSystem
    ),
    crudRoleFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<CrudRoleDto, authForms.CrudRoleForm, CrudRoleCreateDto, CrudRoleUpdateDto>

const dataRoleFields = fieldsFor<DataRoleDto, authForms.DataRoleForm>()
export const dataRoleResource = {
  path: '/auth/data-role',
  title: '数据角色',
  api: dataRoleApi,
  queryApps: true,
  createForApp: (appsId) => ({ ...authForms.dataRoleToForm(), appsId }),
  relations: { appsId: (row) => row.appsId },
  load: () => dataRoleApi.all(),
  toForm: authForms.dataRoleToForm,
  toCreate: authForms.dataRoleToCreate,
  toUpdate: authForms.dataRoleToUpdate,
  tree: {
    nameField: 'names',
    labelFields: ['roleName'],
    searchNames: (row) => Object.values(row.names ?? {}),
    appId: (row) => row.appsId,
    searchFields: ['roleCode', 'roleName', 'remark', 'creatorNic', 'updaterNic', 'deleterNic'],
    parentSearchFields: ['roleName', 'roleCode', 'id'],
    parentId: (row) => row.parentId,
    sortIndex: (row) => row.sortIndex,
    form: {
      parentField: 'parentId',
      appField: 'appsId',
      appId: (values) => values.appsId,
      parentId: (values) => values.parentId,
      child: (values, parent) => ({ ...values, appsId: parent.appsId, parentId: parent.id })
    }
  },
  fields: [
    dataRoleFields.id,
    dataRoleFields.form(
      'appsId',
      '应用',
      {
        kind: 'number',
        numberKind: 'safeInteger',
        table: true,
        required: true,
        formControl: 'app'
      },
      (row) => row.appsId
    ),
    dataRoleFields.form('isActived', '启用', { kind: 'bool', table: true }, (row) => row.isActived),
    dataRoleFields.form(
      'parentId',
      '上级',
      { kind: 'number', numberKind: 'safeInteger', table: true },
      (row) => row.parentId
    ),
    dataRoleFields.form(
      'roleCode',
      '角色编码',
      { kind: 'string', required: true, table: true },
      (row) => row.roleCode
    ),
    dataRoleFields.form(
      'names',
      '角色名称',
      { kind: 'multiLang', table: true, maxLength: 200 },
      (row) => row.names
    ),
    dataRoleFields.form(
      'sortIndex',
      '排序',
      { kind: 'number', numberKind: 'int32', table: true },
      (row) => row.sortIndex
    ),
    dataRoleFields.form(
      'isSystem',
      '系统角色',
      { kind: 'bool', table: true },
      (row) => row.isSystem
    ),
    dataRoleFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<DataRoleDto, authForms.DataRoleForm, DataRoleCreateDto, DataRoleUpdateDto>

const dataRoleUserFields = fieldsFor<DataRoleUserDto, authForms.DataRoleUserForm>()
export const dataRoleUserResource = {
  path: '/auth/data-role-users',
  title: '数据角色用户',
  api: dataRoleUserApi,
  load: (page, size, keyword) =>
    dataRoleUserApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: authForms.dataRoleUserToForm,
  toCreate: authForms.dataRoleUserToCreate,
  toUpdate: authForms.dataRoleUserToUpdate,
  relations: {
    dataRoleId: (row) => row.roleId,
    userId: (row) => row.userId
  },
  fields: [
    dataRoleUserFields.id,
    dataRoleUserFields.form(
      'roleId',
      '角色',
      {
        kind: 'number',
        numberKind: 'safeInteger',
        required: true,
        table: true,
        formControl: 'dataRole'
      },
      (row) => row.roleId
    ),
    dataRoleUserFields.form(
      'userId',
      '用户',
      {
        kind: 'number',
        numberKind: 'safeInteger',
        required: true,
        table: true,
        formControl: 'user'
      },
      (row) => row.userId
    )
  ]
} satisfies ResourceDef<
  DataRoleUserDto,
  authForms.DataRoleUserForm,
  DataRoleUserCreateDto,
  DataRoleUserUpdateDto
>

const companyFields = fieldsFor<CompanyDto, companyForms.CompanyForm>()
export const companyResource = {
  path: '/basc/company',
  title: '公司',
  api: companyApi,
  load: (page, size, keyword) => companyApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: companyForms.companyToForm,
  toCreate: companyForms.companyToCreate,
  toUpdate: companyForms.companyToUpdate,
  fields: [
    companyFields.id,
    companyFields.form(
      'code',
      '主体编码',
      { kind: 'string', required: true, maxLength: 50, table: true },
      (row) => row.code
    ),
    companyFields.form(
      'nameLc',
      '公司名称',
      { kind: 'string', required: true, maxLength: 100, table: true },
      (row) => row.nameLc
    ),
    companyFields.form(
      'nameEn',
      '英文名称',
      { kind: 'string', required: true, maxLength: 100, table: true },
      (row) => row.nameEn
    ),
    companyFields.form(
      'crNumber',
      '登记证编号',
      { kind: 'string', required: true, maxLength: 100, table: true },
      (row) => row.crNumber
    ),
    companyFields.form(
      'legalName',
      '法人姓名',
      { kind: 'string', required: true, maxLength: 50, table: true },
      (row) => row.legalName
    ),
    companyFields.form(
      'countryId',
      '注册国家',
      { kind: 'number', numberKind: 'int32', required: true, table: true },
      (row) => row.countryId
    ),
    companyFields.form(
      'regDate',
      '注册日期',
      { kind: 'date', nullable: true, table: true },
      (row) => row.regDate
    ),
    companyFields.form(
      'expDate',
      '有效期至',
      { kind: 'date', required: true, table: true },
      (row) => row.expDate
    ),
    companyFields.form('isActived', '启用', { kind: 'bool', table: true }, (row) => row.isActived),
    companyFields.form(
      'remark',
      '备注',
      { kind: 'textarea', nullable: true, maxLength: 255, table: true },
      (row) => row.remark
    )
  ]
} satisfies ResourceDef<CompanyDto, companyForms.CompanyForm, CompanyCreateDto, CompanyUpdateDto>

const countryFields = fieldsFor<CountryDto, countryForms.CountryForm>()
export const countryResource = {
  path: '/basc/country',
  title: '国家信息',
  api: countryApi,
  load: (page, size, keyword) => countryApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: countryForms.countryToForm,
  toCreate: countryForms.countryToCreate,
  toUpdate: countryForms.countryToUpdate,
  fields: [
    countryFields.id,
    countryFields.form(
      'code2',
      '二字码',
      { kind: 'string', required: true, maxLength: 50, table: true },
      (row) => row.code2
    ),
    countryFields.form(
      'code3',
      '三字码',
      { kind: 'string', required: true, maxLength: 50, table: true },
      (row) => row.code3
    ),
    countryFields.form('names', '名称', { kind: 'multiLang', table: true }, (row) => row.names),
    countryFields.form(
      'sortIndex',
      '排序',
      { kind: 'number', numberKind: 'int32', required: true, table: true },
      (row) => row.sortIndex
    ),
    countryFields.form(
      'remark',
      '备注',
      { kind: 'textarea', maxLength: 255, table: true },
      (row) => row.remark
    )
  ]
} satisfies ResourceDef<CountryDto, countryForms.CountryForm, CountryCreateDto, CountryUpdateDto>

const cityFields = fieldsFor<CityDto, cityForms.CityForm>()
export const cityResource = {
  path: '/basc/city',
  title: '城市信息',
  api: cityApi,
  load: (page, size, keyword) => cityApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: cityForms.cityToForm,
  toCreate: cityForms.cityToCreate,
  toUpdate: cityForms.cityToUpdate,
  fields: [
    cityFields.id,
    cityFields.form('names', '名称', { kind: 'multiLang', table: true }, (row) => row.names),
    cityFields.form(
      'countryId',
      '国家',
      { kind: 'number', numberKind: 'int32', required: true, table: true },
      (row) => row.countryId
    ),
    cityFields.form(
      'remark',
      '备注',
      { kind: 'textarea', maxLength: 255, table: true },
      (row) => row.remark
    )
  ]
} satisfies ResourceDef<CityDto, cityForms.CityForm, CityCreateDto, CityUpdateDto>

const currencyFields = fieldsFor<CurrencyDto, currencyForms.CurrencyForm>()
export const currencyResource = {
  path: '/basc/currency',
  title: '币种列表',
  api: currencyApi,
  load: (page, size, keyword) => currencyApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: currencyForms.currencyToForm,
  toCreate: currencyForms.currencyToCreate,
  toUpdate: currencyForms.currencyToUpdate,
  fields: [
    currencyFields.id,
    currencyFields.form(
      'code',
      '代码',
      { kind: 'string', required: true, maxLength: 50, table: true },
      (row) => row.code
    ),
    currencyFields.form('names', '名称', { kind: 'multiLang', table: true }, (row) => row.names),
    currencyFields.form(
      'symbol',
      '符号',
      { kind: 'string', required: true, maxLength: 1, table: true },
      (row) => row.symbol
    ),
    currencyFields.form(
      'remark',
      '备注',
      { kind: 'textarea', maxLength: 255, table: true },
      (row) => row.remark
    )
  ]
} satisfies ResourceDef<
  CurrencyDto,
  currencyForms.CurrencyForm,
  CurrencyCreateDto,
  CurrencyUpdateDto
>

const cf = fieldsFor<CodexDto, codex.CodexForm>()
export const codexResource = {
  path: '/basc/codex',
  title: '单据编码',
  api: codexApi,
  load: (page, size, keyword) => codexApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: codex.toForm,
  toCreate: codex.toInput,
  toUpdate: codex.toInput,
  fields: [
    cf.id,
    cf.form('code', '编码', { kind: 'string', required: true, maxLength: 50 }, (r) => r.code),
    cf.form('name', '名称', { kind: 'string', required: true, maxLength: 50 }, (r) => r.name),
    cf.form('prefix', '前缀', { kind: 'string', required: true, maxLength: 50 }, (r) => r.prefix),
    cf.form(
      'datePart',
      '日期格式',
      { kind: 'string', formControl: 'datePart', nullable: true },
      (r) => r.datePart
    ),
    cf.form('numBreak', '分隔符', { kind: 'string', maxLength: 50 }, (r) => r.numBreak),
    cf.form(
      'numLength',
      '值长度',
      { kind: 'number', numberKind: 'byte', required: true },
      (r) => r.numLength
    ),
    cf.form(
      'numStart',
      '开始值',
      { kind: 'number', numberKind: 'int32', required: true },
      (r) => r.numStart
    ),
    cf.form(
      'numLast',
      '最后值',
      { kind: 'number', numberKind: 'int32', nullable: true },
      (r) => r.numLast
    ),
    cf.form(
      'dateLast',
      '日期值',
      { kind: 'string', nullable: true, maxLength: 50 },
      (r) => r.dateLast
    ),
    cf.form('isActived', '启用', { kind: 'bool' }, (r) => r.isActived),
    cf.form('remark', '备注', { kind: 'textarea', nullable: true, maxLength: 255 }, (r) => r.remark)
  ]
} satisfies ResourceDef<CodexDto, codex.CodexForm, CodexInput, CodexInput>

const projectFields = fieldsFor<ProjectDto, projectForms.ProjectForm>()
export const projectResource = {
  path: '/bzss/projects',
  title: '项目',
  api: projectApi,
  load: (page, size, keyword) => projectApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: projectForms.projectToForm,
  toCreate: projectForms.projectToCreate,
  toUpdate: projectForms.projectToUpdate,
  fields: [
    projectFields.id,
    projectFields.form(
      'projCode',
      '项目编码',
      { kind: 'string', table: true },
      (row) => row.projCode
    ),
    projectFields.form(
      'projName',
      '项目名称',
      { kind: 'string', table: true },
      (row) => row.projName
    ),
    projectFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<ProjectDto, projectForms.ProjectForm, ProjectCreateDto, ProjectUpdateDto>

const departmentFields = fieldsFor<DepartmentDto, unitForms.DepartmentForm>()
export const departmentResource = {
  path: '/unit/departments',
  title: '部门',
  api: departmentApi,
  load: (page, size, keyword) =>
    departmentApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: unitForms.departmentToForm,
  toCreate: unitForms.departmentToCreate,
  toUpdate: unitForms.departmentToUpdate,
  fields: [
    departmentFields.id,
    departmentFields.form(
      'deptName',
      '部门名称',
      { kind: 'string', table: true },
      (row) => row.deptName
    ),
    departmentFields.form(
      'empCount',
      '人数',
      { kind: 'number', numberKind: 'int32', table: true, nullable: true },
      (row) => row.empCount
    ),
    departmentFields.form(
      'directorId',
      '负责人',
      { kind: 'number', numberKind: 'safeInteger', table: true, nullable: true },
      (row) => row.directorId
    ),
    departmentFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<
  DepartmentDto,
  unitForms.DepartmentForm,
  DepartmentCreateDto,
  DepartmentUpdateDto
>

const employeeFields = fieldsFor<EmployeeDto, unitForms.EmployeeForm>()
export const employeeResource = {
  path: '/unit/employees',
  title: '员工',
  api: employeeApi,
  relations: {
    departmentId: (row) => row.departmentId,
    userId: (row) => row.userId
  },
  load: (page, size, keyword) => employeeApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: unitForms.employeeToForm,
  toCreate: unitForms.employeeToCreate,
  toUpdate: unitForms.employeeToUpdate,
  fields: [
    employeeFields.id,
    employeeFields.form(
      'departmentId',
      '部门',
      {
        kind: 'number',
        numberKind: 'safeInteger',
        table: true,
        nullable: true,
        formControl: 'department'
      },
      (row) => row.departmentId
    ),
    employeeFields.form(
      'userId',
      '用户',
      {
        kind: 'number',
        numberKind: 'safeInteger',
        table: true,
        nullable: true,
        formControl: 'user'
      },
      (row) => row.userId
    ),
    employeeFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<EmployeeDto, unitForms.EmployeeForm, EmployeeCreateDto, EmployeeUpdateDto>
