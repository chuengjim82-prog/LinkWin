import type { IntegerInputValue } from '../formValues'
import dayjs, { type Dayjs } from 'dayjs'
import { FormValueError, nullableNumber, requiredNumber } from '../formValues'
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

/** 日期使用 Dayjs 编辑，由转换函数生成接口约定的字符串或 null。 */
export interface CompanyForm {
  statusI: IntegerInputValue
  statusS: string
  enName: string
  cnName: string
  crNumber: string
  legalMan: string
  regDate: Dayjs | null
  countryId: IntegerInputValue
  cityName: string
  address: string
  phone: string
  email: string
  remark: string
}

function companyDate(value: Dayjs | null) {
  if (!value || !value.isValid()) throw new FormValueError('请填写注册日期')
  return value.format('YYYY-MM-DDTHH:mm:ss')
}

export function companyToForm(row?: CompanyDto): CompanyForm {
  return {
    statusI: row?.statusI ?? 0,
    statusS: row?.statusS ?? '',
    enName: row?.enName ?? '',
    cnName: row?.cnName ?? '',
    crNumber: row?.crNumber ?? '',
    legalMan: row?.legalMan ?? '',
    regDate: row?.regDate ? dayjs(row.regDate) : null,
    countryId: row?.countryId ?? null,
    cityName: row?.cityName ?? '',
    address: row?.address ?? '',
    phone: row?.phone ?? '',
    email: row?.email ?? '',
    remark: row?.remark ?? ''
  }
}

export function companyToCreate(values: CompanyForm): CompanyCreateDto {
  return {
    statusI: requiredNumber(values.statusI, '状态', 'int32'),
    statusS: values.statusS,
    enName: values.enName,
    cnName: values.cnName,
    crNumber: values.crNumber,
    legalMan: values.legalMan,
    regDate: companyDate(values.regDate),
    countryId: requiredNumber(values.countryId, '国家'),
    cityName: values.cityName,
    address: values.address,
    phone: values.phone,
    email: values.email,
    remark: values.remark
  }
}

export function companyToUpdate(values: CompanyForm): CompanyUpdateDto {
  return {
    statusI: requiredNumber(values.statusI, '状态', 'int32'),
    statusS: values.statusS,
    enName: values.enName,
    cnName: values.cnName,
    crNumber: values.crNumber,
    legalMan: values.legalMan,
    regDate: companyDate(values.regDate),
    countryId: requiredNumber(values.countryId, '国家'),
    cityName: values.cityName,
    address: values.address,
    phone: values.phone,
    email: values.email,
    remark: values.remark
  }
}

export interface CountryForm {
  code2: string
  code3: string
  cnName: string
  enName: string
  currency: string
  timeZone: IntegerInputValue
  remark: string
}

export function countryToForm(row?: CountryDto): CountryForm {
  return {
    code2: row?.code2 ?? '',
    code3: row?.code3 ?? '',
    cnName: row?.cnName ?? '',
    enName: row?.enName ?? '',
    currency: row?.currency ?? '',
    timeZone: row?.timeZone ?? 0,
    remark: row?.remark ?? ''
  }
}

export function countryToCreate(values: CountryForm): CountryCreateDto {
  return {
    code2: values.code2,
    code3: values.code3,
    cnName: values.cnName,
    enName: values.enName,
    currency: values.currency,
    timeZone: requiredNumber(values.timeZone, '时区', 'int32'),
    remark: values.remark
  }
}

export function countryToUpdate(values: CountryForm): CountryUpdateDto {
  return {
    code2: values.code2,
    code3: values.code3,
    cnName: values.cnName,
    enName: values.enName,
    currency: values.currency,
    timeZone: requiredNumber(values.timeZone, '时区', 'int32'),
    remark: values.remark
  }
}

export interface CityForm {
  nameEn: string
  nameLc: string
  countryId: IntegerInputValue
  remark: string
}

export function cityToForm(row?: CityDto): CityForm {
  return {
    nameEn: row?.nameEn ?? '',
    nameLc: row?.nameLc ?? '',
    countryId: row?.countryId ?? null,
    remark: row?.remark ?? ''
  }
}

function cityBody(values: CityForm) {
  return {
    nameEn: values.nameEn,
    nameLc: values.nameLc,
    countryId: requiredNumber(values.countryId, '国家'),
    remark: values.remark
  }
}

export function cityToCreate(values: CityForm): CityCreateDto {
  return cityBody(values)
}

export function cityToUpdate(values: CityForm): CityUpdateDto {
  return cityBody(values)
}

export interface ServKindForm {
  code: string
  nameEn: string
  nameCn: string
  sortIndex: IntegerInputValue
  remark: string
  isActived: boolean
}

export function servKindToForm(row?: ServKindDto): ServKindForm {
  return {
    code: row?.code ?? '',
    nameEn: row?.nameEn ?? '',
    nameCn: row?.nameCn ?? '',
    sortIndex: row?.sortIndex ?? 0,
    remark: row?.remark ?? '',
    isActived: row?.isActived ?? true
  }
}

function servKindBody(values: ServKindForm) {
  return {
    code: values.code,
    nameEn: values.nameEn,
    nameCn: values.nameCn,
    sortIndex: requiredNumber(values.sortIndex, '排序', 'int32'),
    remark: values.remark,
    isActived: values.isActived
  }
}

export function servKindToCreate(values: ServKindForm): ServKindCreateDto {
  return servKindBody(values)
}

export function servKindToUpdate(values: ServKindForm): ServKindUpdateDto {
  return servKindBody(values)
}

export interface ServTypeForm {
  kindId: IntegerInputValue
  code: string
  nameEn: string
  nameCn: string
  sortIndex: IntegerInputValue
  isSale: boolean
  isBuy: boolean
  remark: string
  isActived: boolean
}

export function servTypeToForm(row?: ServTypeDto): ServTypeForm {
  return {
    kindId: row?.kindId ?? null,
    code: row?.code ?? '',
    nameEn: row?.nameEn ?? '',
    nameCn: row?.nameCn ?? '',
    sortIndex: row?.sortIndex ?? 0,
    isSale: row?.isSale ?? false,
    isBuy: row?.isBuy ?? false,
    remark: row?.remark ?? '',
    isActived: row?.isActived ?? true
  }
}

function servTypeBody(values: ServTypeForm) {
  return {
    kindId: requiredNumber(values.kindId, '业务类别'),
    code: values.code,
    nameEn: values.nameEn,
    nameCn: values.nameCn,
    sortIndex: requiredNumber(values.sortIndex, '排序', 'int32'),
    isSale: values.isSale,
    isBuy: values.isBuy,
    remark: values.remark,
    isActived: values.isActived
  }
}

export function servTypeToCreate(values: ServTypeForm): ServTypeCreateDto {
  return servTypeBody(values)
}

export function servTypeToUpdate(values: ServTypeForm): ServTypeUpdateDto {
  return servTypeBody(values)
}

export interface ServAttnForm {
  servTypeId: IntegerInputValue
  fileNameEn: string
  fileNameCn: string
  attnType: string
  fileType: string
  sortIndex: IntegerInputValue
  dirtType: IntegerInputValue
  neAudit: boolean
  neExtract: boolean
  remark: string
}

export function servAttnToForm(row?: ServAttnDto): ServAttnForm {
  return {
    servTypeId: row?.servTypeId ?? null,
    fileNameEn: row?.fileNameEn ?? '',
    fileNameCn: row?.fileNameCn ?? '',
    attnType: row?.attnType ?? '',
    fileType: row?.fileType ?? '',
    sortIndex: row?.sortIndex ?? 0,
    dirtType: row?.dirtType ?? null,
    neAudit: row?.neAudit ?? false,
    neExtract: row?.neExtract ?? false,
    remark: row?.remark ?? ''
  }
}

function servAttnBody(values: ServAttnForm) {
  return {
    servTypeId: requiredNumber(values.servTypeId, '产品服务'),
    fileNameEn: values.fileNameEn,
    fileNameCn: values.fileNameCn,
    attnType: values.attnType,
    fileType: values.fileType,
    sortIndex: requiredNumber(values.sortIndex, '排序', 'int32'),
    dirtType: requiredNumber(values.dirtType, '收集/存入', 'int32'),
    neAudit: values.neAudit,
    neExtract: values.neExtract,
    remark: values.remark
  }
}

export function servAttnToCreate(values: ServAttnForm): ServAttnCreateDto {
  return servAttnBody(values)
}

export function servAttnToUpdate(values: ServAttnForm): ServAttnUpdateDto {
  return servAttnBody(values)
}

export interface ServCostForm {
  servTypeId: IntegerInputValue
  feeItemId: IntegerInputValue
  sortIndex: IntegerInputValue
  payType: IntegerInputValue
  isNecessary: boolean
  remark: string
}

export function servCostToForm(row?: ServCostDto): ServCostForm {
  return {
    servTypeId: row?.servTypeId ?? null,
    feeItemId: row?.feeItemId ?? null,
    sortIndex: row?.sortIndex ?? 0,
    payType: row?.payType ?? null,
    isNecessary: row?.isNecessary ?? false,
    remark: row?.remark ?? ''
  }
}

function servCostBody(values: ServCostForm) {
  return {
    servTypeId: requiredNumber(values.servTypeId, '产品服务'),
    feeItemId: requiredNumber(values.feeItemId, '费用项目'),
    sortIndex: requiredNumber(values.sortIndex, '排序', 'int32'),
    payType: requiredNumber(values.payType, '缴费类型', 'int32'),
    isNecessary: values.isNecessary,
    remark: values.remark
  }
}

export function servCostToCreate(values: ServCostForm): ServCostCreateDto {
  return servCostBody(values)
}

export function servCostToUpdate(values: ServCostForm): ServCostUpdateDto {
  return servCostBody(values)
}

export interface FeeItemForm {
  nameEn: string
  nameCn: string
  itemUnit: string
  suppType: string
  isReimb: boolean
  isSale: boolean
  isBuy: boolean
  remark: string
  isActived: boolean
}

export function feeItemToForm(row?: FeeItemDto): FeeItemForm {
  return {
    nameEn: row?.nameEn ?? '',
    nameCn: row?.nameCn ?? '',
    itemUnit: row?.itemUnit ?? '',
    suppType: row?.suppType ?? '',
    isReimb: row?.isReimb ?? false,
    isSale: row?.isSale ?? false,
    isBuy: row?.isBuy ?? false,
    remark: row?.remark ?? '',
    isActived: row?.isActived ?? true
  }
}

function feeItemBody(values: FeeItemForm) {
  return {
    nameEn: values.nameEn,
    nameCn: values.nameCn,
    itemUnit: values.itemUnit,
    suppType: values.suppType,
    isReimb: values.isReimb,
    isSale: values.isSale,
    isBuy: values.isBuy,
    remark: values.remark,
    isActived: values.isActived
  }
}

export function feeItemToCreate(values: FeeItemForm): FeeItemCreateDto {
  return feeItemBody(values)
}

export function feeItemToUpdate(values: FeeItemForm): FeeItemUpdateDto {
  return feeItemBody(values)
}

export interface CustomerForm {
  code: string
  nameEn: string
  nameCn: string
  countryId: IntegerInputValue
  cityName: string
  contact: string
  phone: string
  email: string
  address: string
  saleManId: IntegerInputValue
  mercherId: IntegerInputValue
  remark: string
  isActived: boolean
}

export function customerToForm(row?: CustomerDto): CustomerForm {
  return {
    code: row?.code ?? '',
    nameEn: row?.nameEn ?? '',
    nameCn: row?.nameCn ?? '',
    countryId: row?.countryId ?? null,
    cityName: row?.cityName ?? '',
    contact: row?.contact ?? '',
    phone: row?.phone ?? '',
    email: row?.email ?? '',
    address: row?.address ?? '',
    saleManId: row?.saleManId ?? null,
    mercherId: row?.mercherId ?? null,
    remark: row?.remark ?? '',
    isActived: row?.isActived ?? true
  }
}

function customerBody(values: CustomerForm) {
  return {
    code: values.code,
    nameEn: values.nameEn,
    nameCn: values.nameCn,
    countryId: requiredNumber(values.countryId, '国家'),
    cityName: values.cityName,
    contact: values.contact,
    phone: values.phone,
    email: values.email,
    address: values.address,
    saleManId: nullableNumber(values.saleManId, '业务员'),
    mercherId: nullableNumber(values.mercherId, '跟单员'),
    remark: values.remark,
    isActived: values.isActived
  }
}

export function customerToCreate(values: CustomerForm): CustomerCreateDto {
  return customerBody(values)
}

export function customerToUpdate(values: CustomerForm): CustomerUpdateDto {
  return customerBody(values)
}

export interface CsReceiverForm {
  customerId: IntegerInputValue
  countryId: IntegerInputValue
  contact: string
  phone: string
  address: string
  isActived: boolean
  remark: string
}

export function csReceiverToForm(row?: CsReceiverDto): CsReceiverForm {
  return {
    customerId: row?.customerId ?? null,
    countryId: row?.countryId ?? null,
    contact: row?.contact ?? '',
    phone: row?.phone ?? '',
    address: row?.address ?? '',
    isActived: row?.isActived ?? false,
    remark: row?.remark ?? ''
  }
}

function csReceiverBody(values: CsReceiverForm) {
  return {
    customerId: requiredNumber(values.customerId, '客户'),
    countryId: requiredNumber(values.countryId, '国家'),
    contact: values.contact,
    phone: values.phone,
    address: values.address,
    isActived: values.isActived,
    remark: values.remark
  }
}

export function csReceiverToCreate(values: CsReceiverForm): CsReceiverCreateDto {
  return csReceiverBody(values)
}

export function csReceiverToUpdate(values: CsReceiverForm): CsReceiverUpdateDto {
  return csReceiverBody(values)
}

export interface SupplierForm {
  code: string
  nameEn: string
  nameCn: string
  nameLc: string
  countryId: IntegerInputValue
  suppType: string
  contact: string
  phone: string
  webUrl: string
  address: string
  remark: string
  isActived: boolean
}

export function supplierToForm(row?: SupplierDto): SupplierForm {
  return {
    code: row?.code ?? '',
    nameEn: row?.nameEn ?? '',
    nameCn: row?.nameCn ?? '',
    nameLc: row?.nameLc ?? '',
    countryId: row?.countryId ?? null,
    suppType: row?.suppType ?? '',
    contact: row?.contact ?? '',
    phone: row?.phone ?? '',
    webUrl: row?.webUrl ?? '',
    address: row?.address ?? '',
    remark: row?.remark ?? '',
    isActived: row?.isActived ?? true
  }
}

function supplierBody(values: SupplierForm) {
  return {
    code: values.code,
    nameEn: values.nameEn,
    nameCn: values.nameCn,
    nameLc: values.nameLc,
    countryId: requiredNumber(values.countryId, '国家'),
    suppType: values.suppType,
    contact: values.contact,
    phone: values.phone,
    webUrl: values.webUrl,
    address: values.address,
    remark: values.remark,
    isActived: values.isActived
  }
}

export function supplierToCreate(values: SupplierForm): SupplierCreateDto {
  return supplierBody(values)
}

export function supplierToUpdate(values: SupplierForm): SupplierUpdateDto {
  return supplierBody(values)
}

export interface CurrencyForm {
  code: string
  name: string
  symbol: string
  remark: string
}

export function currencyToForm(row?: CurrencyDto): CurrencyForm {
  return {
    code: row?.code ?? '',
    name: row?.name ?? '',
    symbol: row?.symbol ?? '',
    remark: row?.remark ?? ''
  }
}

export function currencyToCreate(values: CurrencyForm): CurrencyCreateDto {
  return {
    code: values.code,
    name: values.name,
    symbol: values.symbol,
    remark: values.remark
  }
}

export function currencyToUpdate(values: CurrencyForm): CurrencyUpdateDto {
  return {
    code: values.code,
    name: values.name,
    symbol: values.symbol,
    remark: values.remark
  }
}

export interface ProjectForm {
  projCode: string
  projName: string
  remark: string
}

export function projectToForm(row?: ProjectDto): ProjectForm {
  return {
    projCode: row?.projCode ?? '',
    projName: row?.projName ?? '',
    remark: row?.remark ?? ''
  }
}

export function projectToCreate(values: ProjectForm): ProjectCreateDto {
  return {
    projCode: values.projCode,
    projName: values.projName,
    remark: values.remark
  }
}

export function projectToUpdate(values: ProjectForm): ProjectUpdateDto {
  return {
    projCode: values.projCode,
    projName: values.projName,
    remark: values.remark
  }
}
