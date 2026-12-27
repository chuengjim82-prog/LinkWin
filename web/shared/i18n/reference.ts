import { homeLogs } from './homeLogs'
import { fileAdmin } from './fileAdmin'
import { parameterCompany } from './parameterCompany'
import { languageAdmin } from './languageAdmin'
import { organization } from './organization'
import { userAccess } from './userAccess'
import { permissions } from './permissions'
import { apps } from './apps'
import { consignee } from './consignee'
import { partner } from './partner'
import { optionFee } from './optionFee'
import { formatText, type Parameters } from './common'

const texts = {
  ...homeLogs,
  ...fileAdmin,
  ...parameterCompany,
  ...languageAdmin,
  ...organization,
  ...userAccess,
  ...permissions,
  ...apps,
  ...optionFee,
  ...partner,
  ...consignee,
  'CustPort.Title': ['清关口岸', 'Customs ports', 'منافذ التخليص الجمركي'],
  'CustPort.Manage': ['清关口岸管理', 'Manage customs ports', 'إدارة منافذ التخليص الجمركي'],
  'CustPort.Create': ['新增清关口岸', 'Add customs port', 'إضافة منفذ تخليص جمركي'],
  'CustPort.Edit': ['编辑清关口岸', 'Edit customs port', 'تعديل منفذ التخليص الجمركي'],
  'CustPort.num': ['编号', 'Number', 'الرقم'],
  'CustPort.code': ['编码', 'Code', 'الرمز'],
  'CustPort.names': ['口岸名称', 'Port name', 'اسم المنفذ'],
  'CustPort.countryId': ['所在国家', 'Country', 'الدولة'],
  'CustPort.portType': ['口岸类型', 'Port type', 'نوع المنفذ'],
  'CustPort.sortIndex': ['排序', 'Sort order', 'الترتيب'],
  'CustPort.contact': ['联系人', 'Contact person', 'جهة الاتصال'],
  'CustPort.phone': ['联系电话', 'Phone', 'رقم الهاتف'],
  'CustPort.address': ['联系地址', 'Address', 'العنوان'],
  'CustPort.isActived': ['启用', 'Enabled', 'مفعّل'],
  'CustPort.remark': ['备注', 'Remarks', 'ملاحظات'],
  'CustPort.AllTypes': ['全部类型', 'All types', 'كل الأنواع'],
  'CustPort.NoTypes': [
    '请先在选项管理中配置口岸类型',
    'Configure port types in Options first.',
    'يرجى إعداد أنواع المنافذ في إدارة الخيارات أولاً.'
  ],
  'CustPort.InvalidType': [
    '请选择有效的口岸类型',
    'Select a valid port type.',
    'اختر نوع منفذ صالحًا.'
  ],
  'CustPort.InvalidCountry': ['请选择有效的国家', 'Select a valid country.', 'اختر دولة صالحة.'],
  'CustPort.DuplicateCode': [
    '口岸编码已存在，请刷新后选择已有口岸',
    'This port code already exists. Refresh and select the existing port.',
    'رمز المنفذ موجود بالفعل. حدّث القائمة واختر المنفذ الموجود.'
  ],
  'CustPort.InUse': [
    '该清关口岸已被授权码或提单引用，无法删除',
    'This port is in use by an authorization code or a waybill and cannot be deleted.',
    'لا يمكن حذف هذا المنفذ لارتباطه برمز تفويض أو بوليصة شحن.'
  ],
  'Country.Title': ['国家信息', 'Country', 'الدولة'],
  'Country.Manage': ['国家信息管理', 'Manage countries', 'إدارة الدول'],
  'Country.code2': ['二字码', 'Two-letter code', 'رمز من حرفين'],
  'Country.code3': ['三字码', 'Three-letter code', 'رمز من ثلاثة أحرف'],
  'Country.names': ['名称', 'Name', 'الاسم'],
  'Country.remark': ['备注', 'Remarks', 'ملاحظات'],
  'Country.sortIndex': ['排序', 'Sort order', 'الترتيب'],
  'Country.InvalidNumber': [
    '排序必须是 -2147483648 至 2147483647 之间的整数',
    'Enter an integer from -2147483648 to 2147483647 for the sort order.',
    'أدخل عددًا صحيحًا بين ‎-2147483648 و2147483647 للترتيب.'
  ],
  'Country.Search': [
    '搜索国家名称或代码',
    'Search by country name or code',
    'ابحث باسم الدولة أو رمزها'
  ],
  'Country.NoMatch': ['未找到匹配的国家', 'No matching countries', 'لم يتم العثور على دول مطابقة'],
  'Country.NoData': ['暂无国家数据', 'No countries available', 'لا توجد دول متاحة'],
  'Country.Unavailable': ['国家不可用', 'Country unavailable', 'الدولة غير متاحة'],
  'Country.LoadFailed': [
    '国家加载失败，{error}',
    'Could not load countries. {error}',
    'تعذر تحميل الدول. {error}'
  ],
  'City.Title': ['城市信息', 'City', 'المدينة'],
  'City.Manage': ['城市信息管理', 'Manage cities', 'إدارة المدن'],
  'City.names': ['名称', 'Name', 'الاسم'],
  'City.remark': ['备注', 'Remarks', 'ملاحظات'],
  'City.countryId': ['国家', 'Country', 'الدولة'],
  'City.InvalidNumber': [
    '国家必须是安全范围内的整数',
    'Enter a country ID within the safe integer range.',
    'أدخل معرّف الدولة ضمن نطاق الأعداد الصحيحة الآمنة.'
  ],
  'Currency.Title': ['币种', 'Currency', 'العملة'],
  'Currency.ListTitle': ['币种列表', 'Currencies', 'العملات'],
  'Currency.Manage': ['币种管理', 'Manage currencies', 'إدارة العملات'],
  'Currency.ListManage': ['币种列表管理', 'Manage currencies', 'إدارة العملات'],
  'Currency.names': ['名称', 'Name', 'الاسم'],
  'Currency.remark': ['备注', 'Remarks', 'ملاحظات'],
  'Currency.code': ['代码', 'Code', 'الرمز'],
  'Currency.symbol': ['符号', 'Symbol', 'علامة العملة']
} as const

const areas = new Map<
  string,
  | 'FeeUnit'
  | 'FeeItem'
  | 'CrudInfo'
  | 'CrudItem'
  | 'DataInfo'
  | 'User'
  | 'AppsUser'
  | 'AppsInfo'
  | 'AppsMenu'
  | 'Company'
  | 'Country'
  | 'City'
  | 'CustPort'
  | 'Currency'
  | 'Customer'
  | 'Supplier'
  | 'CsReceiver'
  | 'Consignee'
>([
  ['/finis/fee-unit', 'FeeUnit'],
  ['/finis/fee-item', 'FeeItem'],
  ['/auth/crud-info', 'CrudInfo'],
  ['/auth/crud-item', 'CrudItem'],
  ['/auth/data-info', 'DataInfo'],
  ['/auth/user', 'User'],
  ['/auth/app-access', 'AppsUser'],
  ['/auth/apps-info', 'AppsInfo'],
  ['/auth/apps-menu', 'AppsMenu'],
  ['/basc/company', 'Company'],
  ['/basc/country', 'Country'],
  ['/basc/city', 'City'],
  ['/base/cust-port', 'CustPort'],
  ['/basc/currency', 'Currency'],
  ['/base/consignee', 'Consignee'],
  ['/base/customer', 'Customer'],
  ['/base/supplier', 'Supplier'],
  ['/base/cs-receiver', 'CsReceiver']
] as const)
type Key = keyof typeof texts
function hasText(key: string): key is Key {
  return Object.hasOwn(texts, key)
}

export function referenceTexts(
  t: (area: string, code: string, fallback: string) => string,
  index: number
) {
  function text(key: Key, params?: Parameters) {
    const [page, code] = key.split('.')
    return formatText(t('Page.' + page, code ?? key, texts[key][index] ?? texts[key][0]), params)
  }
  function page(path: string, listTitle = false) {
    const area = areas.get(path)
    if (!area) return
    const list = listTitle && area === 'Currency'
    return {
      title: text(list ? 'Currency.ListTitle' : `${area}.Title`),
      manage: text(list ? 'Currency.ListManage' : `${area}.Manage`),
      field(name: string, fallback: string) {
        const key = area + '.' + name
        return hasText(key) ? text(key) : fallback
      }
    }
  }
  return { text, page }
}
