import { createCrudApi, withAll } from './crud'
import type {
  UserDto,
  UserCreateDto,
  UserUpdateDto,
  UserQueryDto,
  AppsInfoDto,
  AppsInfoCreateDto,
  AppsInfoUpdateDto,
  AppsInfoQueryDto,
  AppsUserDto,
  AppsUserCreateDto,
  AppsUserUpdateDto,
  AppsUserQueryDto,
  CrudInfoDto,
  CrudInfoCreateDto,
  CrudInfoUpdateDto,
  CrudInfoQueryDto,
  CrudItemDto,
  CrudItemCreateDto,
  CrudItemUpdateDto,
  CrudItemQueryDto,
  CrudMenuDto,
  CrudMenuCreateDto,
  CrudMenuUpdateDto,
  CrudMenuQueryDto,
  CrudRoleDto,
  CrudRoleCreateDto,
  CrudRoleUpdateDto,
  CrudRoleQueryDto,
  CrudRoleCrudDto,
  CrudRoleCrudCreateDto,
  CrudRoleCrudUpdateDto,
  CrudRoleCrudQueryDto,
  CrudRoleUserDto,
  CrudRoleUserCreateDto,
  CrudRoleUserUpdateDto,
  CrudRoleUserQueryDto,
  DataRoleDto,
  DataRoleCreateDto,
  DataRoleUpdateDto,
  DataRoleQueryDto,
  DataRoleUserDto,
  DataRoleUserCreateDto,
  DataRoleUserUpdateDto,
  DataRoleUserQueryDto,
  BaseRoleDto,
  BaseRoleCreateDto,
  BaseRoleUpdateDto,
  BaseRoleQueryDto
} from '@/types/auth'
import type {
  DepartmentDto,
  DepartmentCreateDto,
  DepartmentUpdateDto,
  DepartmentQueryDto,
  EmployeeDto,
  EmployeeCreateDto,
  EmployeeUpdateDto,
  EmployeeQueryDto
} from '@/types/unit'
import type {
  CompanyDto,
  CompanyCreateDto,
  CompanyUpdateDto,
  CompanyQueryDto,
  CountryDto,
  CountryCreateDto,
  CountryUpdateDto,
  CountryQueryDto,
  CityDto,
  CityCreateDto,
  CityUpdateDto,
  CityQueryDto,
  ServKindDto,
  ServKindCreateDto,
  ServKindUpdateDto,
  ServKindQueryDto,
  ServTypeDto,
  ServTypeCreateDto,
  ServTypeUpdateDto,
  ServTypeQueryDto,
  ServAttnDto,
  ServAttnCreateDto,
  ServAttnUpdateDto,
  ServAttnQueryDto,
  ServCostDto,
  ServCostCreateDto,
  ServCostUpdateDto,
  ServCostQueryDto,
  FeeItemDto,
  FeeItemCreateDto,
  FeeItemUpdateDto,
  FeeItemQueryDto,
  ServTypeViewDto,
  ServTypeViewQueryDto,
  CustomerDto,
  CustomerCreateDto,
  CustomerUpdateDto,
  CustomerQueryDto,
  CsReceiverDto,
  CsReceiverCreateDto,
  CsReceiverUpdateDto,
  CsReceiverQueryDto,
  SupplierDto,
  SupplierCreateDto,
  SupplierUpdateDto,
  SupplierQueryDto,
  CurrencyDto,
  CurrencyCreateDto,
  CurrencyUpdateDto,
  CurrencyQueryDto,
  ProjectDto,
  ProjectCreateDto,
  ProjectUpdateDto,
  ProjectQueryDto
} from '@/types/bzss'
export const userApi = createCrudApi<UserDto, UserCreateDto, UserUpdateDto, UserQueryDto>(
  '/auth/users'
)
export const appsInfoApi = createCrudApi<
  AppsInfoDto,
  AppsInfoCreateDto,
  AppsInfoUpdateDto,
  AppsInfoQueryDto
>('/auth/apps-infos')
export const appsUserApi = createCrudApi<
  AppsUserDto,
  AppsUserCreateDto,
  AppsUserUpdateDto,
  AppsUserQueryDto
>('/auth/apps-users')
export const crudInfoApi = withAll(
  createCrudApi<CrudInfoDto, CrudInfoCreateDto, CrudInfoUpdateDto, CrudInfoQueryDto>(
    '/auth/crud-infos'
  ),
  { all: true }
)
export const crudItemApi = withAll(
  createCrudApi<CrudItemDto, CrudItemCreateDto, CrudItemUpdateDto, CrudItemQueryDto>(
    '/auth/crud-items'
  ),
  { all: true }
)
export const crudMenuApi = withAll(
  createCrudApi<CrudMenuDto, CrudMenuCreateDto, CrudMenuUpdateDto, CrudMenuQueryDto>(
    '/auth/crud-menus'
  ),
  { all: true }
)
export const crudRoleApi = withAll(
  createCrudApi<CrudRoleDto, CrudRoleCreateDto, CrudRoleUpdateDto, CrudRoleQueryDto>(
    '/auth/crud-roles'
  ),
  { all: true }
)
export const crudRoleCrudApi = createCrudApi<
  CrudRoleCrudDto,
  CrudRoleCrudCreateDto,
  CrudRoleCrudUpdateDto,
  CrudRoleCrudQueryDto
>('/auth/crud-role-cruds')
export const crudRoleUserApi = createCrudApi<
  CrudRoleUserDto,
  CrudRoleUserCreateDto,
  CrudRoleUserUpdateDto,
  CrudRoleUserQueryDto
>('/auth/crud-role-users')
export const dataRoleApi = withAll(
  createCrudApi<DataRoleDto, DataRoleCreateDto, DataRoleUpdateDto, DataRoleQueryDto>(
    '/auth/data-roles'
  ),
  { all: true }
)
export const dataRoleUserApi = createCrudApi<
  DataRoleUserDto,
  DataRoleUserCreateDto,
  DataRoleUserUpdateDto,
  DataRoleUserQueryDto
>('/auth/data-role-users')
export const baseRoleApi = createCrudApi<
  BaseRoleDto,
  BaseRoleCreateDto,
  BaseRoleUpdateDto,
  BaseRoleQueryDto
>('/auth/base-roles')
export const companyApi = createCrudApi<
  CompanyDto,
  CompanyCreateDto,
  CompanyUpdateDto,
  CompanyQueryDto
>('/base/company')
export const countryApi = createCrudApi<
  CountryDto,
  CountryCreateDto,
  CountryUpdateDto,
  CountryQueryDto
>('/base/country')
export const cityApi = createCrudApi<CityDto, CityCreateDto, CityUpdateDto, CityQueryDto>(
  '/base/city'
)
export const servKindApi = createCrudApi<
  ServKindDto,
  ServKindCreateDto,
  ServKindUpdateDto,
  ServKindQueryDto
>('/bzss/api/base/serv-kind')
export const servTypeApi = createCrudApi<
  ServTypeDto,
  ServTypeCreateDto,
  ServTypeUpdateDto,
  ServTypeQueryDto
>('/bzss/api/base/serv-type')
export const servAttnApi = createCrudApi<
  ServAttnDto,
  ServAttnCreateDto,
  ServAttnUpdateDto,
  ServAttnQueryDto
>('/bzss/api/base/serv-attn')
export const servCostApi = createCrudApi<
  ServCostDto,
  ServCostCreateDto,
  ServCostUpdateDto,
  ServCostQueryDto
>('/bzss/api/base/serv-cost')
export const feeItemApi = createCrudApi<
  FeeItemDto,
  FeeItemCreateDto,
  FeeItemUpdateDto,
  FeeItemQueryDto
>('/bzss/api/base/fee-item')
export const servTypeViewApi = createCrudApi<ServTypeViewDto, never, never, ServTypeViewQueryDto>(
  '/bzss/api/base/serv-type-view'
)
export const customerApi = createCrudApi<
  CustomerDto,
  CustomerCreateDto,
  CustomerUpdateDto,
  CustomerQueryDto
>('/bzss/api/base/customer')
export const csReceiverApi = createCrudApi<
  CsReceiverDto,
  CsReceiverCreateDto,
  CsReceiverUpdateDto,
  CsReceiverQueryDto
>('/bzss/api/base/cs-receiver')
export const supplierApi = createCrudApi<
  SupplierDto,
  SupplierCreateDto,
  SupplierUpdateDto,
  SupplierQueryDto
>('/bzss/api/base/supplier')
export const currencyApi = createCrudApi<
  CurrencyDto,
  CurrencyCreateDto,
  CurrencyUpdateDto,
  CurrencyQueryDto
>('/base/currency')
export const projectApi = createCrudApi<
  ProjectDto,
  ProjectCreateDto,
  ProjectUpdateDto,
  ProjectQueryDto
>('/bzss/projects')
export const departmentApi = createCrudApi<
  DepartmentDto,
  DepartmentCreateDto,
  DepartmentUpdateDto,
  DepartmentQueryDto
>('/unit/departments')
export const employeeApi = createCrudApi<
  EmployeeDto,
  EmployeeCreateDto,
  EmployeeUpdateDto,
  EmployeeQueryDto
>('/unit/employees')
