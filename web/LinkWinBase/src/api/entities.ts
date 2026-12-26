import { createCrudApi, withAll } from './crud'
import type { CodexDto, CodexInput } from '@/resources/forms/codex'
import type { PagedQuery } from '@/types/api'
import type {
  UserDto,
  UserCreateDto,
  UserUpdateDto,
  UserQueryDto,
  AppsInfoDto,
  AppsInfoCreateDto,
  AppsInfoUpdateDto,
  AppsInfoQueryDto,
  DataInfoDto,
  DataInfoCreateDto,
  DataInfoUpdateDto,
  DataInfoQueryDto,
  CrudInfoDto,
  CrudInfoCreateDto,
  CrudInfoUpdateDto,
  CrudInfoQueryDto,
  CrudItemDto,
  CrudItemCreateDto,
  CrudItemUpdateDto,
  CrudItemQueryDto,
  AppsMenuDto,
  AppsMenuCreateDto,
  AppsMenuUpdateDto,
  AppsMenuQueryDto,
  CrudRoleDto,
  CrudRoleCreateDto,
  CrudRoleUpdateDto,
  CrudRoleQueryDto,
  DataRoleDto,
  DataRoleCreateDto,
  DataRoleUpdateDto,
  DataRoleQueryDto,
  DataRoleUserDto,
  DataRoleUserCreateDto,
  DataRoleUserUpdateDto,
  DataRoleUserQueryDto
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
export const dataInfoApi = withAll(
  createCrudApi<DataInfoDto, DataInfoCreateDto, DataInfoUpdateDto, DataInfoQueryDto>(
    '/auth/data-infos'
  ),
  { all: true }
)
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
export const appsMenuApi = withAll(
  createCrudApi<AppsMenuDto, AppsMenuCreateDto, AppsMenuUpdateDto, AppsMenuQueryDto>(
    '/auth/apps-menus'
  ),
  { all: true }
)
export const crudRoleApi = withAll(
  createCrudApi<CrudRoleDto, CrudRoleCreateDto, CrudRoleUpdateDto, CrudRoleQueryDto>(
    '/auth/crud-roles'
  ),
  { all: true }
)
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
export const companyApi = createCrudApi<
  CompanyDto,
  CompanyCreateDto,
  CompanyUpdateDto,
  CompanyQueryDto
>('/basc/companies')
export const countryApi = createCrudApi<
  CountryDto,
  CountryCreateDto,
  CountryUpdateDto,
  CountryQueryDto
>('/basc/countries')
export const cityApi = createCrudApi<CityDto, CityCreateDto, CityUpdateDto, CityQueryDto>(
  '/basc/cities'
)
export const currencyApi = createCrudApi<
  CurrencyDto,
  CurrencyCreateDto,
  CurrencyUpdateDto,
  CurrencyQueryDto
>('/basc/currencies')

export const codexApi = createCrudApi<CodexDto, CodexInput, CodexInput, PagedQuery>('/basc/codexs')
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
