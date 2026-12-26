export const partner = {
  'Customer.Title': ['客户信息', 'Customer', 'العميل'],
  'Customer.Manage': ['客户信息管理', 'Manage customers', 'إدارة العملاء'],
  'Customer.countryId': ['国家', 'Country', 'الدولة'],
  'Customer.contact': ['联系人', 'Contact person', 'جهة الاتصال'],
  'Customer.phone': ['电话', 'Phone', 'الهاتف'],
  'Customer.address': ['地址', 'Address', 'العنوان'],
  'Customer.isActived': ['启用', 'Enabled', 'مفعّل'],
  'Customer.remark': ['备注', 'Remarks', 'ملاحظات'],
  'Customer.code': ['编码', 'Code', 'الرمز'],
  'Customer.nameCn': ['中文名', 'Chinese name', 'الاسم بالصينية'],
  'Customer.nameEn': ['英文名', 'English name', 'الاسم بالإنجليزية'],
  'Customer.Name': ['名称', 'Name', 'الاسم'],
  'Customer.cityName': ['城市', 'City', 'المدينة'],
  'Customer.email': ['邮箱', 'Email', 'البريد الإلكتروني'],
  'Customer.saleManId': ['业务员', 'Sales representative', 'مندوب المبيعات'],
  'Customer.mercherId': ['跟单员', 'Order coordinator', 'مسؤول متابعة الطلبات'],
  'Customer.LongCity': [
    '（城市中文名超过 {limit} 个字符）{name}',
    '(Chinese city name exceeds {limit} characters) {name}',
    '(يتجاوز اسم المدينة بالصينية {limit} حرفًا) {name}'
  ],
  'Customer.CitySearch': [
    '搜索城市名称或译名',
    'Search by city name or translation',
    'ابحث باسم المدينة أو ترجمته'
  ],
  'Customer.ChooseCountry': ['请先选择国家', 'Select a country first', 'اختر الدولة أولًا'],
  'Customer.CityNoMatch': ['未找到匹配的城市', 'No matching cities', 'لا توجد مدن مطابقة'],
  'Customer.CityEmpty': [
    '该国家暂无城市数据',
    'No cities available for this country',
    'لا توجد مدن متاحة لهذه الدولة'
  ],
  'Customer.CityFailed': [
    '城市加载失败，{error}',
    'Could not load cities. {error}',
    'تعذر تحميل المدن. {error}'
  ],
  'Customer.ListInvalid': [
    '{name}列表格式不正确',
    'Invalid list format for {name}',
    'تنسيق القائمة غير صالح ({name})'
  ],
  'Customer.ListChanged': [
    '{name}列表已变化，请重试',
    'List changed. Retry loading {name}.',
    'تغيرت القائمة. أعد تحميل {name}.'
  ],
  'Customer.RowInvalid': [
    '{name}记录格式不正确',
    'Invalid record for {name}',
    'سجل غير صالح ({name})'
  ],
  'Customer.ListDuplicate': [
    '{name}分页数据重复，请重试',
    'Duplicate records. Retry loading {name}.',
    'سجلات مكررة. أعد تحميل {name}.'
  ],
  'Customer.Incomplete': [
    '{name}列表不完整',
    'Incomplete list for {name}',
    'القائمة غير مكتملة ({name})'
  ],
  'Supplier.Title': ['供应商信息', 'Supplier', 'المورد'],
  'Supplier.Manage': ['供应商信息管理', 'Manage suppliers', 'إدارة الموردين'],
  'Supplier.countryId': ['国家', 'Country', 'الدولة'],
  'Supplier.contact': ['联系人', 'Contact person', 'جهة الاتصال'],
  'Supplier.phone': ['电话', 'Phone', 'الهاتف'],
  'Supplier.address': ['地址', 'Address', 'العنوان'],
  'Supplier.isActived': ['启用', 'Enabled', 'مفعّل'],
  'Supplier.remark': ['备注', 'Remarks', 'ملاحظات'],
  'Supplier.code': ['编码', 'Code', 'الرمز'],
  'Supplier.nameCn': ['中文名', 'Chinese name', 'الاسم بالصينية'],
  'Supplier.nameEn': ['英文名', 'English name', 'الاسم بالإنجليزية'],
  'Supplier.Name': ['名称', 'Name', 'الاسم'],
  'Supplier.nameLc': ['本地名', 'Local name', 'الاسم المحلي'],
  'Supplier.suppType': ['类别', 'Supplier type', 'نوع المورد'],
  'Supplier.sortIndex': ['排序', 'Order', 'الترتيب'],
  'Supplier.webUrl': ['网址', 'Website', 'الموقع الإلكتروني'],
  'CsReceiver.Title': ['客户收货地址', 'Customer delivery address', 'عنوان تسليم العميل'],
  'CsReceiver.Manage': [
    '客户收货地址管理',
    'Manage customer delivery addresses',
    'إدارة عناوين تسليم العملاء'
  ],
  'CsReceiver.countryId': ['国家', 'Country', 'الدولة'],
  'CsReceiver.contact': ['联系人', 'Contact person', 'جهة الاتصال'],
  'CsReceiver.phone': ['电话', 'Phone', 'الهاتف'],
  'CsReceiver.address': ['地址', 'Address', 'العنوان'],
  'CsReceiver.isActived': ['启用', 'Enabled', 'مفعّل'],
  'CsReceiver.remark': ['备注', 'Remarks', 'ملاحظات'],
  'CsReceiver.customerId': ['客户', 'Customer', 'العميل']
} as const
