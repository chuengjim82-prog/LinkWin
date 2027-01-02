import { rolePermissions } from './rolePermissions'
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
  'Codex.Title': ['单据编码', 'Document numbering', 'ترقيم المستندات'],
  'Codex.Manage': ['单据编码管理', 'Manage document numbering', 'إدارة ترقيم المستندات'],
  'Codex.code': ['编码', 'Code', 'الرمز'],
  'Codex.name': ['名称', 'Name', 'الاسم'],
  'Codex.prefix': ['前缀', 'Prefix', 'البادئة'],
  'Codex.datePart': ['日期格式', 'Date format', 'تنسيق التاريخ'],
  'Codex.numBreak': ['分隔符', 'Separator', 'الفاصل'],
  'Codex.numLength': ['值长度', 'Digit count', 'عدد الخانات'],
  'Codex.numStart': ['开始值', 'Start value', 'القيمة الأولى'],
  'Codex.numLast': ['最后值', 'Last value', 'آخر قيمة'],
  'Codex.dateLast': ['日期值', 'Date value', 'قيمة التاريخ'],
  'Codex.isActived': ['启用', 'Enabled', 'مفعّل'],
  'Codex.remark': ['备注', 'Remarks', 'ملاحظات'],
  'Codex.DateNone': ['无', 'None', 'بدون'],
  'Codex.DateY': ['4位年', 'Year (YYYY)', 'السنة (YYYY)'],
  'Codex.DateYM': ['4位年月', 'Year and month (YYMM)', 'السنة والشهر (YYMM)'],
  'Codex.DateM1': ['6位年月', 'Year and month (YYYYMM)', 'السنة والشهر (YYYYMM)'],
  'Codex.DateM2': ['2位月份', 'Month (MM)', 'الشهر (MM)'],
  'Codex.DateD1': ['6位年月日', 'Date (YYMMDD)', 'التاريخ (YYMMDD)'],
  'Codex.DateD2': ['8位年月日', 'Date (YYYYMMDD)', 'التاريخ (YYYYMMDD)'],
  ...rolePermissions,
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
  'DlvStation.Title': ['派送站点', 'Delivery stops', 'محطات التوصيل'],
  'DlvStation.Manage': ['派送站点管理', 'Manage delivery stops', 'إدارة محطات التوصيل'],
  'DlvStation.Create': ['新增派送站点', 'Add delivery stop', 'إضافة محطة توصيل'],
  'DlvStation.Edit': ['编辑派送站点', 'Edit delivery stop', 'تعديل محطة توصيل'],
  'DlvStation.dlvRouteId': ['派送路线', 'Delivery route', 'مسار التوصيل'],
  'DlvStation.cityStationId': ['城市站点', 'City station', 'محطة المدينة'],
  'DlvStation.sortIndex': ['排序', 'Sort order', 'الترتيب'],
  'DlvStation.isActived': ['启用', 'Enabled', 'مفعّل'],
  'DlvStation.remark': ['备注', 'Remarks', 'ملاحظات'],
  'DlvStation.AllRoutes': ['全部路线', 'All routes', 'كل المسارات'],
  'DlvStation.RouteSearch': [
    '搜索路线名称或编码',
    'Search by route name or code',
    'ابحث باسم المسار أو رمزه'
  ],
  'DlvStation.StationSearch': ['搜索站点名称', 'Search stations', 'ابحث باسم المحطة'],
  'DlvStation.ChooseRoute': ['请先选择派送路线', 'Select a route first', 'اختر مسار التوصيل أولاً'],
  'DlvStation.NoRoutes': [
    '暂无启用的路线，请先在「派送路线」中新增或启用路线。',
    'Add or enable a route in Delivery routes first.',
    'أضف مسارًا أو فعّله أولاً في مسارات التوصيل.'
  ],
  'DlvStation.NoStations': [
    '路线所在国家暂无可用站点，请先在「城市信息 → 城市站点」中新增或启用站点。',
    'No stations in this country. Add or enable one in Cities → City stations.',
    'لا توجد محطات متاحة في هذه الدولة. أضف محطة أو فعّلها في المدن ← محطات المدينة.'
  ],
  'DlvStation.InvalidRoute': [
    '请选择有效的派送路线',
    'Select an enabled delivery route.',
    'اختر مسار توصيل مفعّلاً.'
  ],
  'DlvStation.InvalidStation': [
    '请选择路线所在国家已启用的城市站点',
    'Select an enabled station in the same country as the route.',
    'اختر محطة مفعّلة في دولة المسار.'
  ],
  'DlvRoute.Title': ['派送路线', 'Delivery routes', 'مسارات التوصيل'],
  'DlvRoute.Manage': ['派送路线管理', 'Manage delivery routes', 'إدارة مسارات التوصيل'],
  'DlvRoute.Create': ['新增派送路线', 'Add delivery route', 'إضافة مسار توصيل'],
  'DlvRoute.Edit': ['编辑派送路线', 'Edit delivery route', 'تعديل مسار التوصيل'],
  'DlvRoute.code': ['路线编码', 'Route code', 'رمز المسار'],
  'DlvRoute.names': ['路线名称', 'Route name', 'اسم المسار'],
  'DlvRoute.countryId': ['所在国家', 'Country', 'الدولة'],
  'DlvRoute.podPortId': ['卸货港口', 'Port of discharge', 'ميناء التفريغ'],
  'DlvRoute.destCityId': ['目的城市', 'Destination city', 'مدينة الوجهة'],
  'DlvRoute.sortIndex': ['排序', 'Sort order', 'الترتيب'],
  'DlvRoute.isActived': ['启用', 'Enabled', 'مفعّل'],
  'DlvRoute.remark': ['备注', 'Remarks', 'ملاحظات'],
  'DlvRoute.AllCountries': ['全部国家', 'All countries', 'كل الدول'],
  'DlvRoute.PortSearch': [
    '搜索港口名称或编码',
    'Search by port name or code',
    'ابحث باسم الميناء أو رمزه'
  ],
  'DlvRoute.NoPorts': [
    '该国家暂无可用港口，请先在「卸货港口」中新增或启用港口。',
    'No ports available for this country. Add or enable a port in Ports of discharge.',
    'لا توجد موانئ متاحة لهذه الدولة. أضف ميناءً أو فعّله في موانئ التفريغ.'
  ],
  'DlvRoute.InvalidPort': [
    '请选择该国家下已启用的卸货港口',
    'Select an enabled port in this country.',
    'اختر ميناء تفريغ مفعّلاً في هذه الدولة.'
  ],
  'DlvRoute.InvalidCity': [
    '请选择该国家下的有效目的城市',
    'Select a destination city in this country.',
    'اختر مدينة وجهة في هذه الدولة.'
  ],
  'DlvRoute.InvalidCountry': ['请选择有效的国家', 'Select a valid country.', 'اختر دولة صالحة.'],
  'DlvRoute.DuplicateCode': [
    '路线编码已存在，请使用其他编码',
    'This route code already exists. Use a different code.',
    'رمز المسار موجود بالفعل. استخدم رمزًا آخر.'
  ],
  'DlvRoute.InvalidCode': [
    '路线编码超过 50 字节或含不支持的字符',
    'The route code exceeds 50 bytes or contains unsupported characters.',
    'يتجاوز رمز المسار 50 بايت أو يحتوي على أحرف غير مدعومة.'
  ],
  'DlvRoute.PortInUse': [
    '该卸货港口已被派送路线引用，不能删除、停用或更换国家',
    'A delivery route uses this port. You cannot delete it, disable it or change its country.',
    'لا يمكن حذف ميناء التفريغ أو تعطيله أو تغيير دولته لأنه مستخدم في مسار توصيل.'
  ],
  'PodPort.Title': ['卸货港口', 'Ports of discharge', 'موانئ التفريغ'],
  'PodPort.Manage': ['卸货港口管理', 'Manage ports of discharge', 'إدارة موانئ التفريغ'],
  'PodPort.Create': ['新增卸货港口', 'Add port of discharge', 'إضافة ميناء تفريغ'],
  'PodPort.Edit': ['编辑卸货港口', 'Edit port of discharge', 'تعديل ميناء التفريغ'],
  'PodPort.code': ['编码', 'Code', 'الرمز'],
  'PodPort.names': ['港口名称', 'Port name', 'اسم الميناء'],
  'PodPort.countryId': ['所在国家', 'Country', 'الدولة'],
  'PodPort.cityId': ['所在城市', 'City', 'المدينة'],
  'PodPort.sortIndex': ['排序', 'Sort order', 'الترتيب'],
  'PodPort.contact': ['联系人', 'Contact person', 'جهة الاتصال'],
  'PodPort.phone': ['联系电话', 'Phone', 'رقم الهاتف'],
  'PodPort.address': ['联系地址', 'Address', 'العنوان'],
  'PodPort.isActived': ['启用', 'Enabled', 'مفعّل'],
  'PodPort.remark': ['备注', 'Remarks', 'ملاحظات'],
  'PodPort.AllCountries': ['全部国家', 'All countries', 'كل الدول'],
  'PodPort.InvalidName': [
    '港口中文名称超过 250 字节或含不支持的字符',
    'The Chinese port name exceeds 250 bytes or contains unsupported characters.',
    'يتجاوز اسم الميناء بالصينية 250 بايت أو يحتوي على أحرف غير مدعومة.'
  ],
  'PodPort.InvalidCode': [
    '港口编码超过 50 字节或含不支持的字符',
    'The port code exceeds 50 bytes or contains unsupported characters.',
    'يتجاوز رمز الميناء 50 بايت أو يحتوي على أحرف غير مدعومة.'
  ],
  'PodPort.InvalidPhone': [
    '联系电话超过 50 字节或含不支持的字符',
    'The phone number exceeds 50 bytes or contains unsupported characters.',
    'يتجاوز رقم الهاتف 50 بايت أو يحتوي على أحرف غير مدعومة.'
  ],
  'PodPort.InvalidCountry': ['请选择有效的国家', 'Select a valid country.', 'اختر دولة صالحة.'],
  'PodPort.InvalidCity': [
    '请选择该国家下的有效城市',
    'Select a city in the selected country.',
    'اختر مدينة في الدولة المحددة.'
  ],
  'PodPort.DuplicateCode': [
    '港口编码已存在，请刷新后选择已有港口',
    'This port code already exists. Refresh and select the existing port.',
    'رمز الميناء موجود بالفعل. حدّث القائمة واختر الميناء الموجود.'
  ],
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
  'CityStation.Title': ['城市站点', 'City stations', 'محطات المدينة'],
  'CityStation.Manage': ['城市站点管理', 'Manage city stations', 'إدارة محطات المدينة'],
  'CityStation.names': ['站点名称', 'Station name', 'اسم المحطة'],
  'CityStation.cityId': ['所在城市', 'City', 'المدينة'],
  'CityStation.sortIndex': ['排序', 'Order', 'الترتيب'],
  'CityStation.isActived': ['启用', 'Enabled', 'مفعّل'],
  'CityStation.remark': ['备注', 'Remarks', 'ملاحظات'],
  'CityStation.Unavailable': ['城市不可用', 'City unavailable', 'المدينة غير متاحة'],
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
  | 'Codex'
  | 'CrudRole'
  | 'DataRole'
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
  | 'CityStation'
  | 'City'
  | 'CustPort'
  | 'PodPort'
  | 'DlvRoute'
  | 'DlvStation'
  | 'Currency'
  | 'Customer'
  | 'Supplier'
  | 'CsReceiver'
  | 'Consignee'
>([
  ['/basc/codex', 'Codex'],
  ['/auth/crud-role', 'CrudRole'],
  ['/auth/data-role', 'DataRole'],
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
  ['/base/city-station', 'CityStation'],
  ['/basc/city', 'City'],
  ['/base/cust-port', 'CustPort'],
  ['/base/pod-port', 'PodPort'],
  ['/base/dlv-route', 'DlvRoute'],
  ['/base/dlv-station', 'DlvStation'],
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
    return formatText(
      t(
        page === 'RolePermission' ? 'Common.RolePermission' : 'Page.' + page,
        code ?? key,
        texts[key][index] ?? texts[key][0]
      ),
      params
    )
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
