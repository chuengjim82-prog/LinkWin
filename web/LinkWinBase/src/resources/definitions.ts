import { fieldsFor } from './fields'
import * as codex from './forms/codex'
import type { ResourceDef } from './types'
import * as authForms from './forms/auth'
import * as unitForms from './forms/unit'
import * as bzssForms from './forms/bzss'
import * as api from '@/api/entities'
import type {
  UserDto,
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
import type {
  DepartmentDto,
  DepartmentCreateDto,
  DepartmentUpdateDto,
  EmployeeDto,
  EmployeeCreateDto,
  EmployeeUpdateDto
} from '@/types/unit'
import type {
  CompanyDto,
  CompanyCreateDto,
  CompanyUpdateDto,
  CountryDto,
  CountryCreateDto,
  CountryUpdateDto,
  CityDto,
  CityCreateDto,
  CityUpdateDto,
  CurrencyDto,
  CurrencyCreateDto,
  CurrencyUpdateDto,
  ProjectDto,
  ProjectCreateDto,
  ProjectUpdateDto
} from '@/types/bzss'

const userFields = fieldsFor<UserDto, authForms.UserForm>()
export const userResource = {
  path: '/auth/users',
  title: '用户',
  api: api.userApi,
  relations: { languageName: (row) => row.languageName },
  readOnlyReason: (row) =>
    row.userName.trim().toLowerCase() === 'admin' ? 'admin 用户不可编辑或删除' : undefined,
  load: (page, size, keyword) => api.userApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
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
    userFields.form('avatar', '头像', { kind: 'string', table: true }, (row) => row.avatar),
    userFields.form('phone', '电话', { kind: 'string', table: true }, (row) => row.phone),
    userFields.form(
      'email',
      '邮箱',
      { kind: 'string', required: true, table: true },
      (row) => row.email
    ),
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
  path: '/auth/apps-infos',
  title: '应用',
  api: api.appsInfoApi,
  load: (page, size, keyword) =>
    api.appsInfoApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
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

const appsUserFields = fieldsFor<AppsUserDto, authForms.AppsUserForm>()
export const appsUserResource = {
  path: '/auth/apps-users',
  title: '应用用户',
  api: api.appsUserApi,
  relations: {
    appsId: (row) => row.appsId,
    userId: (row) => row.userId
  },
  load: (page, size, keyword) =>
    api.appsUserApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: authForms.appsUserToForm,
  toCreate: authForms.appsUserToCreate,
  toUpdate: authForms.appsUserToUpdate,
  fields: [
    appsUserFields.id,
    appsUserFields.form(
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
    appsUserFields.form(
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
    appsUserFields.form('isAdmin', '管理员', { kind: 'bool', table: true }, (row) => row.isAdmin),
    appsUserFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<AppsUserDto, authForms.AppsUserForm, AppsUserCreateDto, AppsUserUpdateDto>

const dataInfoFields = fieldsFor<DataInfoDto, authForms.DataInfoForm>()
export const dataInfoResource = {
  path: '/auth/data-infos',
  title: '数据资源',
  api: api.dataInfoApi,
  readOnlyReason: (row) => (row.isSystem ? '系统预设资源只读' : undefined),
  relations: { appsId: (row) => row.appsId },
  load: () => api.dataInfoApi.all(),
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
  path: '/auth/crud-infos',
  title: '功能',
  api: api.crudInfoApi,
  relations: { dataInfoId: (row) => row.dataInfoId || null, appsId: (row) => row.appsId },
  load: () => api.crudInfoApi.all(),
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
  path: '/auth/crud-items',
  title: '功能接口',
  api: api.crudItemApi,
  relations: { crudId: (row) => row.crudInfoId },
  load: () => api.crudItemApi.all(),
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
  path: '/auth/apps-menus',
  title: '菜单',
  api: api.appsMenuApi,
  queryApps: true,
  relations: { crudId: (row) => row.crudInfoId, appsId: (row) => row.appsId },
  load: () => api.appsMenuApi.all(),
  toForm: authForms.appsMenuToForm,
  toCreate: authForms.appsMenuToCreate,
  toUpdate: authForms.appsMenuToUpdate,
  tree: {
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
      'openType',
      '打开方式',
      { kind: 'bool', table: true, nullable: true },
      (row) => row.openType
    ),
    appsMenuFields.form(
      'sortIndex',
      '排序',
      { kind: 'number', numberKind: 'int32', table: true },
      (row) => row.sortIndex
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
  path: '/auth/crud-roles',
  title: '功能角色',
  api: api.crudRoleApi,
  relations: { appsId: (row) => row.appsId },
  load: () => api.crudRoleApi.all(),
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
    crudRoleFields.id,
    crudRoleFields.form('isActived', '启用', { kind: 'bool', table: true }, (row) => row.isActived),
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

const crudRoleCrudFields = fieldsFor<CrudRoleCrudDto, authForms.CrudRoleCrudForm>()
export const crudRoleCrudResource = {
  path: '/auth/crud-role-cruds',
  title: '角色功能',
  api: api.crudRoleCrudApi,
  load: (page, size, keyword) =>
    api.crudRoleCrudApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: authForms.crudRoleCrudToForm,
  toCreate: authForms.crudRoleCrudToCreate,
  toUpdate: authForms.crudRoleCrudToUpdate,
  relations: {
    crudRoleId: (row) => row.crudRoleId,
    crudInfoId: (row) => row.crudInfoId
  },
  fields: [
    crudRoleCrudFields.id,
    crudRoleCrudFields.form(
      'crudRoleId',
      '功能角色',
      {
        kind: 'number',
        numberKind: 'safeInteger',
        required: true,
        table: true,
        formControl: 'crudRole'
      },
      (row) => row.crudRoleId
    ),
    crudRoleCrudFields.form(
      'crudInfoId',
      '功能',
      {
        kind: 'number',
        numberKind: 'safeInteger',
        required: true,
        table: true,
        formControl: 'crudInfoId'
      },
      (row) => row.crudInfoId
    )
  ]
} satisfies ResourceDef<
  CrudRoleCrudDto,
  authForms.CrudRoleCrudForm,
  CrudRoleCrudCreateDto,
  CrudRoleCrudUpdateDto
>

const crudRoleUserFields = fieldsFor<CrudRoleUserDto, authForms.CrudRoleUserForm>()
export const crudRoleUserResource = {
  path: '/auth/crud-role-users',
  title: '角色用户',
  api: api.crudRoleUserApi,
  load: (page, size, keyword) =>
    api.crudRoleUserApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: authForms.crudRoleUserToForm,
  toCreate: authForms.crudRoleUserToCreate,
  toUpdate: authForms.crudRoleUserToUpdate,
  relations: {
    crudRoleId: (row) => row.roleId,
    userId: (row) => row.userId
  },
  fields: [
    crudRoleUserFields.id,
    crudRoleUserFields.form(
      'begDate',
      '开始日期',
      { kind: 'string', formControl: 'dateOnly', table: true },
      (row) => row.begDate?.slice(0, 10)
    ),
    crudRoleUserFields.form(
      'endDate',
      '结束日期',
      { kind: 'string', formControl: 'dateOnly', table: true },
      (row) => row.endDate?.slice(0, 10)
    ),
    crudRoleUserFields.form(
      'roleId',
      '角色',
      {
        kind: 'number',
        numberKind: 'safeInteger',
        required: true,
        table: true,
        formControl: 'crudRole'
      },
      (row) => row.roleId
    ),
    crudRoleUserFields.form(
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
  CrudRoleUserDto,
  authForms.CrudRoleUserForm,
  CrudRoleUserCreateDto,
  CrudRoleUserUpdateDto
>

const dataRoleFields = fieldsFor<DataRoleDto, authForms.DataRoleForm>()
export const dataRoleResource = {
  path: '/auth/data-roles',
  title: '数据角色',
  api: api.dataRoleApi,
  relations: { appsId: (row) => row.appsId },
  load: () => api.dataRoleApi.all(),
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
    dataRoleFields.form('isActived', '启用', { kind: 'bool', table: true }, (row) => row.isActived),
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
  api: api.dataRoleUserApi,
  load: (page, size, keyword) =>
    api.dataRoleUserApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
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

const baseRoleFields = fieldsFor<BaseRoleDto, authForms.BaseRoleForm>()
export const baseRoleResource = {
  path: '/auth/base-roles',
  title: '基础角色',
  api: api.baseRoleApi,
  relations: { appsId: (row) => row.appsId },
  load: (page, size, keyword) =>
    api.baseRoleApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: authForms.baseRoleToForm,
  toCreate: authForms.baseRoleToCreate,
  toUpdate: authForms.baseRoleToUpdate,
  fields: [
    baseRoleFields.id,
    baseRoleFields.form(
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
    baseRoleFields.form(
      'roleCode',
      '角色编码',
      { kind: 'string', table: true },
      (row) => row.roleCode
    ),
    baseRoleFields.form(
      'roleName',
      '角色名称',
      { kind: 'string', required: true, table: true },
      (row) => row.roleName
    ),
    baseRoleFields.form(
      'sortIndex',
      '排序',
      { kind: 'number', numberKind: 'int32', table: true, nullable: true },
      (row) => row.sortIndex
    ),
    baseRoleFields.form(
      'isSystem',
      '系统内置',
      { kind: 'bool', table: true },
      (row) => row.isSystem
    ),
    baseRoleFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<BaseRoleDto, authForms.BaseRoleForm, BaseRoleCreateDto, BaseRoleUpdateDto>

const companyFields = fieldsFor<CompanyDto, bzssForms.CompanyForm>()
export const companyResource = {
  path: '/base/company',
  title: '公司',
  api: api.companyApi,
  load: (page, size, keyword) =>
    api.companyApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: bzssForms.companyToForm,
  toCreate: bzssForms.companyToCreate,
  toUpdate: bzssForms.companyToUpdate,
  fields: [
    companyFields.id,
    companyFields.form(
      'statusI',
      '状态',
      { kind: 'number', numberKind: 'int32', required: true, table: true },
      (row) => row.statusI
    ),
    companyFields.form(
      'statusS',
      '状态说明',
      { kind: 'string', required: true, table: true },
      (row) => row.statusS
    ),
    companyFields.form(
      'cnName',
      '中文名',
      { kind: 'string', required: true, table: true },
      (row) => row.cnName
    ),
    companyFields.form(
      'enName',
      '英文名',
      { kind: 'string', required: true, table: true },
      (row) => row.enName
    ),
    companyFields.form(
      'crNumber',
      '注册号',
      { kind: 'string', required: true, table: true },
      (row) => row.crNumber
    ),
    companyFields.form(
      'legalMan',
      '法人',
      { kind: 'string', required: true, table: true },
      (row) => row.legalMan
    ),
    companyFields.form(
      'regDate',
      '注册日期',
      { kind: 'date', required: true, table: true },
      (row) => row.regDate
    ),
    companyFields.form(
      'countryId',
      '国家',
      { kind: 'number', numberKind: 'safeInteger', required: true, table: true },
      (row) => row.countryId
    ),
    companyFields.form(
      'cityName',
      '城市',
      { kind: 'string', required: true, table: true },
      (row) => row.cityName
    ),
    companyFields.form(
      'address',
      '地址',
      { kind: 'string', required: true, table: true },
      (row) => row.address
    ),
    companyFields.form(
      'phone',
      '电话',
      { kind: 'string', required: true, table: true },
      (row) => row.phone
    ),
    companyFields.form(
      'email',
      '邮箱',
      { kind: 'string', required: true, table: true },
      (row) => row.email
    ),
    companyFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<CompanyDto, bzssForms.CompanyForm, CompanyCreateDto, CompanyUpdateDto>

const countryFields = fieldsFor<CountryDto, bzssForms.CountryForm>()
export const countryResource = {
  path: '/base/country',
  title: '国家信息',
  api: api.countryApi,
  load: (page, size, keyword) =>
    api.countryApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: bzssForms.countryToForm,
  toCreate: bzssForms.countryToCreate,
  toUpdate: bzssForms.countryToUpdate,
  fields: [
    countryFields.id,
    countryFields.form(
      'code2',
      '二字码',
      { kind: 'string', required: true, table: true },
      (row) => row.code2
    ),
    countryFields.form(
      'code3',
      '三字码',
      { kind: 'string', required: true, table: true },
      (row) => row.code3
    ),
    countryFields.form('names', '名称', { kind: 'multiLang', table: true }, (row) => row.names),
    countryFields.form(
      'currency',
      '币种',
      { kind: 'string', required: true, table: true },
      (row) => row.currency
    ),
    countryFields.form(
      'timeZone',
      '时区',
      { kind: 'number', numberKind: 'int32', required: true, table: true },
      (row) => row.timeZone
    ),
    countryFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<CountryDto, bzssForms.CountryForm, CountryCreateDto, CountryUpdateDto>

const cityFields = fieldsFor<CityDto, bzssForms.CityForm>()
export const cityResource = {
  path: '/base/city',
  title: '城市信息',
  api: api.cityApi,
  load: (page, size, keyword) => api.cityApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: bzssForms.cityToForm,
  toCreate: bzssForms.cityToCreate,
  toUpdate: bzssForms.cityToUpdate,
  fields: [
    cityFields.id,
    cityFields.form('names', '名称', { kind: 'multiLang', table: true }, (row) => row.names),
    cityFields.form('nameLc', '本地名', { kind: 'string', table: true }, (row) => row.nameLc),
    cityFields.form(
      'countryId',
      '国家',
      { kind: 'number', numberKind: 'safeInteger', required: true, table: true },
      (row) => row.countryId
    ),
    cityFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<CityDto, bzssForms.CityForm, CityCreateDto, CityUpdateDto>

const currencyFields = fieldsFor<CurrencyDto, bzssForms.CurrencyForm>()
export const currencyResource = {
  path: '/base/currency',
  title: '币种列表',
  api: api.currencyApi,
  load: (page, size, keyword) =>
    api.currencyApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: bzssForms.currencyToForm,
  toCreate: bzssForms.currencyToCreate,
  toUpdate: bzssForms.currencyToUpdate,
  fields: [
    currencyFields.id,
    currencyFields.form(
      'code',
      '代码',
      { kind: 'string', required: true, table: true },
      (row) => row.code
    ),
    currencyFields.form('names', '名称', { kind: 'multiLang', table: true }, (row) => row.names),
    currencyFields.form(
      'symbol',
      '符号',
      { kind: 'string', required: true, table: true },
      (row) => row.symbol
    ),
    currencyFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<CurrencyDto, bzssForms.CurrencyForm, CurrencyCreateDto, CurrencyUpdateDto>

const cf = fieldsFor<codex.CodexDto, codex.CodexForm>()
export const codexResource = {
  path: '/basc/codex',
  title: '单据编码',
  api: api.codexApi,
  load: (page, size, keyword) => api.codexApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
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
} satisfies ResourceDef<codex.CodexDto, codex.CodexForm, codex.CodexInput, codex.CodexInput>

const projectFields = fieldsFor<ProjectDto, bzssForms.ProjectForm>()
export const projectResource = {
  path: '/bzss/projects',
  title: '项目',
  api: api.projectApi,
  load: (page, size, keyword) =>
    api.projectApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: bzssForms.projectToForm,
  toCreate: bzssForms.projectToCreate,
  toUpdate: bzssForms.projectToUpdate,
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
} satisfies ResourceDef<ProjectDto, bzssForms.ProjectForm, ProjectCreateDto, ProjectUpdateDto>

const departmentFields = fieldsFor<DepartmentDto, unitForms.DepartmentForm>()
export const departmentResource = {
  path: '/unit/departments',
  title: '部门',
  api: api.departmentApi,
  load: (page, size, keyword) =>
    api.departmentApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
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
  api: api.employeeApi,
  relations: {
    departmentId: (row) => row.departmentId,
    userId: (row) => row.userId
  },
  load: (page, size, keyword) =>
    api.employeeApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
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
