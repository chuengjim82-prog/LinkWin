import { fieldsFor } from './fields'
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
  CrudInfoDto,
  CrudInfoCreateDto,
  CrudInfoUpdateDto,
  CrudItemDto,
  CrudItemCreateDto,
  CrudItemUpdateDto,
  CrudMenuDto,
  CrudMenuCreateDto,
  CrudMenuUpdateDto,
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
  ServKindDto,
  ServKindCreateDto,
  ServKindUpdateDto,
  ServTypeDto,
  ServTypeCreateDto,
  ServTypeUpdateDto,
  ServAttnDto,
  ServAttnCreateDto,
  ServAttnUpdateDto,
  ServCostDto,
  ServCostCreateDto,
  ServCostUpdateDto,
  FeeItemDto,
  FeeItemCreateDto,
  FeeItemUpdateDto,
  CustomerDto,
  CustomerCreateDto,
  CustomerUpdateDto,
  CsReceiverDto,
  CsReceiverCreateDto,
  CsReceiverUpdateDto,
  SupplierDto,
  SupplierCreateDto,
  SupplierUpdateDto,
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
      'appsName',
      '应用名称',
      { kind: 'string', table: true },
      (row) => row.appsName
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

const crudInfoFields = fieldsFor<CrudInfoDto, authForms.CrudInfoForm>()
export const crudInfoResource = {
  path: '/auth/crud-infos',
  title: '功能',
  api: api.crudInfoApi,
  relations: { appsId: (row) => row.appsId },
  load: () => api.crudInfoApi.all(),
  toForm: authForms.crudInfoToForm,
  toCreate: authForms.crudInfoToCreate,
  toUpdate: authForms.crudInfoToUpdate,
  tree: {
    nameField: 'crudName',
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
    crudInfoFields.form(
      'parentId',
      '上级',
      { kind: 'number', numberKind: 'safeInteger', table: true },
      (row) => row.parentId
    ),
    crudInfoFields.form(
      'crudName',
      '功能名称',
      { kind: 'string', table: true },
      (row) => row.crudName
    ),
    crudInfoFields.form(
      'crudCode',
      '功能编码',
      { kind: 'string', required: true, table: true },
      (row) => row.crudCode
    ),
    crudInfoFields.form(
      'crudType',
      '功能类型',
      { kind: 'number', numberKind: 'int32', table: true },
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
  load: () => api.crudItemApi.all(),
  toForm: authForms.crudItemToForm,
  toCreate: authForms.crudItemToCreate,
  toUpdate: authForms.crudItemToUpdate,
  tree: {
    nameField: 'apiPath',
    labelFields: ['method', 'apiPath'],
    searchFields: ['method', 'apiPath', 'remark', 'creatorNic', 'updaterNic', 'deleterNic'],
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
      'crudId',
      '功能',
      {
        kind: 'number',
        numberKind: 'safeInteger',
        table: true,
        nullable: true,
        formControl: 'crudInfo'
      },
      (row) => row.crudId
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
      'apiPath',
      '接口路径',
      { kind: 'string', table: true },
      (row) => row.apiPath
    ),
    crudItemFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<CrudItemDto, authForms.CrudItemForm, CrudItemCreateDto, CrudItemUpdateDto>

const crudMenuFields = fieldsFor<CrudMenuDto, authForms.CrudMenuForm>()
export const crudMenuResource = {
  path: '/auth/crud-menus',
  title: '菜单',
  api: api.crudMenuApi,
  queryApps: true,
  relations: { crudId: (row) => row.crudId, appsId: (row) => row.appsId },
  load: () => api.crudMenuApi.all(),
  toForm: authForms.crudMenuToForm,
  toCreate: authForms.crudMenuToCreate,
  toUpdate: authForms.crudMenuToUpdate,
  tree: {
    nameField: 'menuName',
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
        menuType: authForms.crudMenuDefaultForParent(parent.id)
      }),
      defaultFromParent: { field: 'menuType', value: authForms.crudMenuDefaultForParent }
    }
  },
  fields: [
    crudMenuFields.id,
    crudMenuFields.form(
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
    crudMenuFields.form(
      'crudId',
      '功能',
      {
        kind: 'number',
        numberKind: 'safeInteger',
        table: true,
        nullable: true,
        formControl: 'crudInfo'
      },
      (row) => row.crudId
    ),
    crudMenuFields.form(
      'parentId',
      '上级',
      { kind: 'number', numberKind: 'safeInteger', table: true },
      (row) => row.parentId
    ),
    crudMenuFields.form(
      'menuCode',
      '菜单编码',
      { kind: 'string', required: true, table: true },
      (row) => row.menuCode
    ),
    crudMenuFields.form(
      'menuName',
      '菜单名称',
      { kind: 'string', table: true },
      (row) => row.menuName
    ),
    crudMenuFields.form(
      'menuType',
      '菜单类型',
      { kind: 'string', required: true, table: true, formControl: 'menuType' },
      (row) => row.menuType
    ),
    crudMenuFields.form(
      'iconName',
      '图标',
      { kind: 'icon', required: true, table: true },
      (row) => row.iconName
    ),
    crudMenuFields.form(
      'routePath',
      '路由',
      { kind: 'string', table: true },
      (row) => row.routePath
    ),
    crudMenuFields.form(
      'redirect',
      '重定向',
      { kind: 'string', table: true },
      (row) => row.redirect
    ),
    crudMenuFields.form(
      'openType',
      '打开方式',
      { kind: 'bool', table: true, nullable: true },
      (row) => row.openType
    ),
    crudMenuFields.form(
      'sortIndex',
      '排序',
      { kind: 'number', numberKind: 'int32', table: true },
      (row) => row.sortIndex
    ),
    crudMenuFields.form('isHided', '隐藏', { kind: 'bool', table: true }, (row) => row.isHided),
    crudMenuFields.form(
      'allowAny',
      '匿名访问',
      { kind: 'bool', table: true },
      (row) => row.allowAny
    ),
    crudMenuFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<CrudMenuDto, authForms.CrudMenuForm, CrudMenuCreateDto, CrudMenuUpdateDto>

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
    nameField: 'roleName',
    searchFields: ['roleCode', 'roleName', 'remark', 'creatorNic', 'updaterNic', 'deleterNic'],
    parentSearchFields: ['roleName', 'roleCode', 'id'],
    parentId: (row) => row.parentId,
    sortIndex: (row) => row.sortIndex,
    form: {
      parentField: 'parentId',
      parentId: (values) => values.parentId,
      child: (values, parent) => ({ ...values, parentId: parent.id })
    }
  },
  fields: [
    crudRoleFields.id,
    crudRoleFields.form(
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
    crudRoleFields.form(
      'parentId',
      '上级',
      { kind: 'number', numberKind: 'safeInteger', table: true },
      (row) => row.parentId
    ),
    crudRoleFields.form(
      'roleCode',
      '角色编码',
      { kind: 'string', table: true },
      (row) => row.roleCode
    ),
    crudRoleFields.form(
      'roleName',
      '角色名称',
      { kind: 'string', required: true, table: true },
      (row) => row.roleName
    ),
    crudRoleFields.form(
      'sortIndex',
      '排序',
      { kind: 'number', numberKind: 'int32', table: true, nullable: true },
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
    nameField: 'roleName',
    searchFields: ['roleCode', 'roleName', 'remark', 'creatorNic', 'updaterNic', 'deleterNic'],
    parentSearchFields: ['roleName', 'roleCode', 'id'],
    parentId: (row) => row.parentId,
    sortIndex: (row) => row.sortIndex,
    form: {
      parentField: 'parentId',
      parentId: (values) => values.parentId,
      child: (values, parent) => ({ ...values, parentId: parent.id })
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
        nullable: true,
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
      { kind: 'string', table: true },
      (row) => row.roleCode
    ),
    dataRoleFields.form(
      'roleName',
      '角色名称',
      { kind: 'string', required: true, table: true },
      (row) => row.roleName
    ),
    dataRoleFields.form(
      'sortIndex',
      '排序',
      { kind: 'number', numberKind: 'int32', table: true, nullable: true },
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
    countryFields.form(
      'cnName',
      '中文名',
      { kind: 'string', required: true, table: true },
      (row) => row.cnName
    ),
    countryFields.form(
      'enName',
      '英文名',
      { kind: 'string', required: true, table: true },
      (row) => row.enName
    ),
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
    cityFields.form(
      'nameEn',
      '英文名',
      { kind: 'string', required: true, table: true },
      (row) => row.nameEn
    ),
    cityFields.form(
      'nameLc',
      '本地名',
      { kind: 'string', required: true, table: true },
      (row) => row.nameLc
    ),
    cityFields.form(
      'countryId',
      '国家',
      { kind: 'number', numberKind: 'safeInteger', required: true, table: true },
      (row) => row.countryId
    ),
    cityFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<CityDto, bzssForms.CityForm, CityCreateDto, CityUpdateDto>

const servKindFields = fieldsFor<ServKindDto, bzssForms.ServKindForm>()
export const servKindResource = {
  path: '/base/serv-kind',
  title: '产品服务',
  api: api.servKindApi,
  load: (page, size, keyword) =>
    api.servKindApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: bzssForms.servKindToForm,
  toCreate: bzssForms.servKindToCreate,
  toUpdate: bzssForms.servKindToUpdate,
  fields: [
    servKindFields.id,
    servKindFields.form(
      'code',
      '编码',
      { kind: 'string', required: true, table: true },
      (row) => row.code
    ),
    servKindFields.form(
      'nameEn',
      '英文名',
      { kind: 'string', required: true, table: true },
      (row) => row.nameEn
    ),
    servKindFields.form(
      'nameCn',
      '中文名',
      { kind: 'string', required: true, table: true },
      (row) => row.nameCn
    ),
    servKindFields.form(
      'sortIndex',
      '排序',
      { kind: 'number', numberKind: 'int32', required: true, table: true },
      (row) => row.sortIndex
    ),
    servKindFields.form('isActived', '启用', { kind: 'bool', table: true }, (row) => row.isActived),
    servKindFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<ServKindDto, bzssForms.ServKindForm, ServKindCreateDto, ServKindUpdateDto>

const servTypeFields = fieldsFor<ServTypeDto, bzssForms.ServTypeForm>()
export const servTypeResource = {
  path: '/base/serv-type',
  title: '服务类型',
  api: api.servTypeApi,
  load: (page, size, keyword) =>
    api.servTypeApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: bzssForms.servTypeToForm,
  toCreate: bzssForms.servTypeToCreate,
  toUpdate: bzssForms.servTypeToUpdate,
  fields: [
    servTypeFields.id,
    servTypeFields.form(
      'kindId',
      '业务类别',
      { kind: 'number', numberKind: 'safeInteger', required: true, table: true },
      (row) => row.kindId
    ),
    servTypeFields.form(
      'code',
      '编码',
      { kind: 'string', required: true, table: true },
      (row) => row.code
    ),
    servTypeFields.form(
      'nameEn',
      '英文名',
      { kind: 'string', required: true, table: true },
      (row) => row.nameEn
    ),
    servTypeFields.form(
      'nameCn',
      '中文名',
      { kind: 'string', required: true, table: true },
      (row) => row.nameCn
    ),
    servTypeFields.form(
      'sortIndex',
      '排序',
      { kind: 'number', numberKind: 'int32', required: true, table: true },
      (row) => row.sortIndex
    ),
    servTypeFields.form('isSale', '销售', { kind: 'bool', table: true }, (row) => row.isSale),
    servTypeFields.form('isBuy', '采购', { kind: 'bool', table: true }, (row) => row.isBuy),
    servTypeFields.form('isActived', '启用', { kind: 'bool', table: true }, (row) => row.isActived),
    servTypeFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<ServTypeDto, bzssForms.ServTypeForm, ServTypeCreateDto, ServTypeUpdateDto>

const servAttnFields = fieldsFor<ServAttnDto, bzssForms.ServAttnForm>()
export const servAttnResource = {
  path: '/base/serv-attn',
  title: '产品服务附件',
  api: api.servAttnApi,
  load: (page, size, keyword) =>
    api.servAttnApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: bzssForms.servAttnToForm,
  toCreate: bzssForms.servAttnToCreate,
  toUpdate: bzssForms.servAttnToUpdate,
  fields: [
    servAttnFields.id,
    servAttnFields.form(
      'servTypeId',
      '产品服务',
      { kind: 'number', numberKind: 'safeInteger', required: true, table: true },
      (row) => row.servTypeId
    ),
    servAttnFields.form(
      'fileNameEn',
      '英文名',
      { kind: 'string', required: true, table: true },
      (row) => row.fileNameEn
    ),
    servAttnFields.form(
      'fileNameCn',
      '中文名',
      { kind: 'string', required: true, table: true },
      (row) => row.fileNameCn
    ),
    servAttnFields.form(
      'attnType',
      '附件类型',
      { kind: 'string', required: true, table: true },
      (row) => row.attnType
    ),
    servAttnFields.form(
      'fileType',
      '文件类型',
      { kind: 'string', required: true, table: true },
      (row) => row.fileType
    ),
    servAttnFields.form(
      'sortIndex',
      '排序',
      { kind: 'number', numberKind: 'int32', required: true, table: true },
      (row) => row.sortIndex
    ),
    servAttnFields.form(
      'dirtType',
      '收集/存入',
      { kind: 'number', numberKind: 'int32', required: true, table: true },
      (row) => row.dirtType
    ),
    servAttnFields.form('neAudit', '需要审核', { kind: 'bool', table: true }, (row) => row.neAudit),
    servAttnFields.form(
      'neExtract',
      '提取内容',
      { kind: 'bool', table: true },
      (row) => row.neExtract
    ),
    servAttnFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<ServAttnDto, bzssForms.ServAttnForm, ServAttnCreateDto, ServAttnUpdateDto>

const servCostFields = fieldsFor<ServCostDto, bzssForms.ServCostForm>()
export const servCostResource = {
  path: '/base/serv-cost',
  title: '产品服务费用',
  api: api.servCostApi,
  load: (page, size, keyword) =>
    api.servCostApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: bzssForms.servCostToForm,
  toCreate: bzssForms.servCostToCreate,
  toUpdate: bzssForms.servCostToUpdate,
  fields: [
    servCostFields.id,
    servCostFields.form(
      'servTypeId',
      '产品服务',
      { kind: 'number', numberKind: 'safeInteger', required: true },
      (row) => row.servTypeId
    ),
    servCostFields.form(
      'feeItemId',
      '费用项目',
      { kind: 'number', numberKind: 'safeInteger', required: true, table: true },
      (row) => row.feeItemId
    ),
    servCostFields.form(
      'sortIndex',
      '排序',
      { kind: 'number', numberKind: 'int32', required: true, table: true },
      (row) => row.sortIndex
    ),
    servCostFields.form(
      'payType',
      '缴费类型',
      { kind: 'number', numberKind: 'int32', required: true, table: true },
      (row) => row.payType
    ),
    servCostFields.form(
      'isNecessary',
      '是否必缴',
      { kind: 'bool', table: true },
      (row) => row.isNecessary
    ),
    servCostFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<ServCostDto, bzssForms.ServCostForm, ServCostCreateDto, ServCostUpdateDto>

const feeItemFields = fieldsFor<FeeItemDto, bzssForms.FeeItemForm>()
export const feeItemResource = {
  path: '/base/fee-item',
  title: '费用项目',
  api: api.feeItemApi,
  load: (page, size, keyword) =>
    api.feeItemApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: bzssForms.feeItemToForm,
  toCreate: bzssForms.feeItemToCreate,
  toUpdate: bzssForms.feeItemToUpdate,
  fields: [
    feeItemFields.id,
    feeItemFields.form(
      'nameEn',
      '英文名',
      { kind: 'string', required: true, table: true },
      (row) => row.nameEn
    ),
    feeItemFields.form(
      'nameCn',
      '中文名',
      { kind: 'string', required: true, table: true },
      (row) => row.nameCn
    ),
    feeItemFields.form(
      'itemUnit',
      '费用单位',
      { kind: 'string', required: true, table: true },
      (row) => row.itemUnit
    ),
    feeItemFields.form(
      'suppType',
      '收费对象',
      { kind: 'string', table: true, formControl: 'suppType' },
      (row) => row.suppType
    ),
    feeItemFields.form('isReimb', '实报实销', { kind: 'bool', table: true }, (row) => row.isReimb),
    feeItemFields.form('isSale', '销售', { kind: 'bool', table: true }, (row) => row.isSale),
    feeItemFields.form('isBuy', '采购', { kind: 'bool', table: true }, (row) => row.isBuy),
    feeItemFields.form('isActived', '启用', { kind: 'bool', table: true }, (row) => row.isActived),
    feeItemFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<FeeItemDto, bzssForms.FeeItemForm, FeeItemCreateDto, FeeItemUpdateDto>

const customerFields = fieldsFor<CustomerDto, bzssForms.CustomerForm>()
export const customerResource = {
  path: '/base/customer',
  title: '客户信息',
  api: api.customerApi,
  load: (page, size, keyword) =>
    api.customerApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: bzssForms.customerToForm,
  toCreate: bzssForms.customerToCreate,
  toUpdate: bzssForms.customerToUpdate,
  fields: [
    customerFields.id,
    customerFields.form(
      'code',
      '编码',
      { kind: 'string', required: true, table: true },
      (row) => row.code
    ),
    customerFields.form(
      'nameCn',
      '中文名',
      { kind: 'string', required: true, table: true },
      (row) => row.nameCn
    ),
    customerFields.form(
      'nameEn',
      '英文名',
      { kind: 'string', required: true, table: true },
      (row) => row.nameEn
    ),
    customerFields.form(
      'countryId',
      '国家',
      { kind: 'number', numberKind: 'safeInteger', required: true, table: true },
      (row) => row.countryId
    ),
    customerFields.form('cityName', '城市', { kind: 'string', table: true }, (row) => row.cityName),
    customerFields.form('contact', '联系人', { kind: 'string', table: true }, (row) => row.contact),
    customerFields.form('phone', '电话', { kind: 'string', table: true }, (row) => row.phone),
    customerFields.form('email', '邮箱', { kind: 'string', table: true }, (row) => row.email),
    customerFields.form('address', '地址', { kind: 'string', table: true }, (row) => row.address),
    customerFields.form(
      'saleManId',
      '业务员',
      { kind: 'number', numberKind: 'safeInteger', table: true, nullable: true },
      (row) => row.saleManId
    ),
    customerFields.form(
      'mercherId',
      '跟单员',
      { kind: 'number', numberKind: 'safeInteger', table: true, nullable: true },
      (row) => row.mercherId
    ),
    customerFields.form('isActived', '启用', { kind: 'bool', table: true }, (row) => row.isActived),
    customerFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<CustomerDto, bzssForms.CustomerForm, CustomerCreateDto, CustomerUpdateDto>

const csReceiverFields = fieldsFor<CsReceiverDto, bzssForms.CsReceiverForm>()
export const csReceiverResource = {
  path: '/base/cs-receiver',
  title: '客户收货地址',
  api: api.csReceiverApi,
  load: (page, size, keyword) =>
    api.csReceiverApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: bzssForms.csReceiverToForm,
  toCreate: bzssForms.csReceiverToCreate,
  toUpdate: bzssForms.csReceiverToUpdate,
  fields: [
    csReceiverFields.id,
    csReceiverFields.form(
      'customerId',
      '客户',
      { kind: 'number', numberKind: 'safeInteger', required: true, table: true },
      (row) => row.customerId
    ),
    csReceiverFields.form(
      'countryId',
      '国家',
      { kind: 'number', numberKind: 'safeInteger', required: true, table: true },
      (row) => row.countryId
    ),
    csReceiverFields.form(
      'contact',
      '联系人',
      { kind: 'string', required: true, table: true },
      (row) => row.contact
    ),
    csReceiverFields.form(
      'phone',
      '电话',
      { kind: 'string', required: true, table: true },
      (row) => row.phone
    ),
    csReceiverFields.form(
      'address',
      '地址',
      { kind: 'string', required: true, table: true },
      (row) => row.address
    ),
    csReceiverFields.form(
      'isActived',
      '启用',
      { kind: 'bool', table: true },
      (row) => row.isActived
    ),
    csReceiverFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<
  CsReceiverDto,
  bzssForms.CsReceiverForm,
  CsReceiverCreateDto,
  CsReceiverUpdateDto
>

const supplierFields = fieldsFor<SupplierDto, bzssForms.SupplierForm>()
export const supplierResource = {
  path: '/base/supplier',
  title: '供应商信息',
  api: api.supplierApi,
  load: (page, size, keyword) =>
    api.supplierApi.page({ page, size, ...(keyword ? { keyword } : {}) }),
  toForm: bzssForms.supplierToForm,
  toCreate: bzssForms.supplierToCreate,
  toUpdate: bzssForms.supplierToUpdate,
  fields: [
    supplierFields.id,
    supplierFields.form(
      'code',
      '编码',
      { kind: 'string', required: true, table: true },
      (row) => row.code
    ),
    supplierFields.form(
      'nameEn',
      '英文名',
      { kind: 'string', required: true, table: true },
      (row) => row.nameEn
    ),
    supplierFields.form(
      'nameCn',
      '中文名',
      { kind: 'string', required: true, table: true },
      (row) => row.nameCn
    ),
    supplierFields.form(
      'nameLc',
      '本地名',
      { kind: 'string', required: true, table: true },
      (row) => row.nameLc
    ),
    supplierFields.form(
      'countryId',
      '国家',
      { kind: 'number', numberKind: 'safeInteger', required: true, table: true },
      (row) => row.countryId
    ),
    supplierFields.form(
      'suppType',
      '类别',
      { kind: 'string', required: true, table: true, formControl: 'suppType' },
      (row) => row.suppType
    ),
    supplierFields.form('contact', '联系人', { kind: 'string', table: true }, (row) => row.contact),
    supplierFields.form('phone', '电话', { kind: 'string', table: true }, (row) => row.phone),
    supplierFields.form('webUrl', '网址', { kind: 'string', table: true }, (row) => row.webUrl),
    supplierFields.form('address', '地址', { kind: 'string', table: true }, (row) => row.address),
    supplierFields.form('isActived', '启用', { kind: 'bool', table: true }, (row) => row.isActived),
    supplierFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<SupplierDto, bzssForms.SupplierForm, SupplierCreateDto, SupplierUpdateDto>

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
    currencyFields.form(
      'name',
      '名称',
      { kind: 'string', required: true, table: true },
      (row) => row.name
    ),
    currencyFields.form(
      'symbol',
      '符号',
      { kind: 'string', required: true, table: true },
      (row) => row.symbol
    ),
    currencyFields.form('remark', '备注', { kind: 'textarea', table: true }, (row) => row.remark)
  ]
} satisfies ResourceDef<CurrencyDto, bzssForms.CurrencyForm, CurrencyCreateDto, CurrencyUpdateDto>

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
