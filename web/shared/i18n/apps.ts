export const apps = {
  'AppsInfo.Title': ['应用', 'Application', 'تطبيق'],
  'AppsInfo.Manage': ['应用管理', 'Manage applications', 'إدارة التطبيقات'],
  'AppsInfo.appsCode': ['应用编码', 'Application code', 'رمز التطبيق'],
  'AppsInfo.names': ['应用名称', 'Application name', 'اسم التطبيق'],
  'AppsInfo.appKey': ['AppKey', 'App key', 'مفتاح التطبيق'],
  'AppsInfo.appSecret': ['密钥', 'App secret', 'المفتاح السري'],
  'AppsInfo.webUrl': ['应用网址', 'Application URL', 'رابط التطبيق'],
  'AppsInfo.sortIndex': ['排序', 'Sort order', 'ترتيب العرض'],
  'AppsInfo.remark': ['备注', 'Remarks', 'ملاحظات'],
  'AppsInfo.Authorize': ['授权', 'Grant access', 'منح الوصول'],
  'AppsInfo.KeepSecret': [
    '留空则不修改',
    'Leave blank to keep the current secret',
    'اتركه فارغًا للاحتفاظ بالمفتاح الحالي'
  ],
  'AppsInfo.MaxLength': [
    '{name}不能超过{max}个字符',
    '{name} cannot exceed {max} characters',
    'الحد الأقصى لحقل {name} هو {max} حرفًا'
  ],
  'AppsInfo.Integer': ['请输入有效的整数', 'Enter a valid integer', 'أدخل عددًا صحيحًا صالحًا'],
  'AppsMenu.Title': ['菜单', 'Menu', 'قائمة'],
  'AppsMenu.Manage': ['菜单管理', 'Manage menus', 'إدارة القوائم'],
  'AppsMenu.appsId': ['应用', 'Application', 'التطبيق'],
  'AppsMenu.crudInfoId': ['功能', 'Feature', 'الوظيفة'],
  'AppsMenu.parentId': ['上级', 'Parent', 'القائمة الأم'],
  'AppsMenu.menuCode': ['菜单编码', 'Menu code', 'رمز القائمة'],
  'AppsMenu.names': ['菜单名称', 'Menu name', 'اسم القائمة'],
  'AppsMenu.menuType': ['菜单类型', 'Menu type', 'نوع القائمة'],
  'AppsMenu.iconName': ['图标', 'Icon', 'الأيقونة'],
  'AppsMenu.routePath': ['路由', 'Route', 'المسار'],
  'AppsMenu.redirect': ['重定向', 'Redirect', 'إعادة التوجيه'],
  'AppsMenu.openType': ['打开方式', 'Open mode', 'طريقة الفتح'],
  'AppsMenu.sortIndex': ['排序', 'Sort order', 'ترتيب العرض'],
  'AppsMenu.isExpand': ['是否展开', 'Expand by default', 'توسيع افتراضي'],
  'AppsMenu.isHided': ['隐藏', 'Hidden', 'مخفي'],
  'AppsMenu.allowAny': ['匿名访问', 'Allow anonymous access', 'السماح بالوصول دون تسجيل الدخول'],
  'AppsMenu.remark': ['备注', 'Remarks', 'ملاحظات'],
  'AppsMenu.Directory': ['目录', 'Directory', 'مجلد'],
  'AppsMenu.Menu': ['菜单', 'Menu', 'قائمة'],
  'AppsMenu.UnknownType': ['未识别类型', 'Unknown type', 'نوع غير معروف'],
  'AppsMenu.SelectType': ['请选择菜单类型', 'Select a menu type', 'اختر نوع القائمة'],
  'AppsMenu.InvalidType': [
    '原菜单类型无效，请重新选择',
    'The saved menu type is invalid. Select another type.',
    'نوع القائمة المحفوظ غير صالح. اختر نوعًا آخر.'
  ],
  'AppsMenu.Root': ['顶级菜单', 'Top level', 'المستوى الأعلى'],
  'AppsMenu.SelectParent': [
    '请选择上级或顶级',
    'Select a parent or the top level',
    'اختر القائمة الأم أو المستوى الأعلى'
  ],
  'AppsMenu.InvalidParent': [
    '上级不合法，请重新选择',
    'Select a valid parent',
    'اختر قائمة أم صالحة'
  ],
  'AppsMenu.ParentMissing': ['上级不存在', 'Parent not found', 'القائمة الأم غير موجودة'],
  'AppsMenu.AppLocked': [
    '存在下级节点，请先调整下级节点后再修改所属应用',
    'Move child items before changing the application.',
    'انقل العناصر الفرعية قبل تغيير التطبيق.'
  ],
  'AppsMenu.Integer': ['请输入有效的整数', 'Enter a valid integer', 'أدخل عددًا صحيحًا صالحًا'],
  'AppsMenu.SelectApp': [
    '请选择应用，可搜索名称或编号',
    'Search applications by name or ID',
    'ابحث عن تطبيق بالاسم أو المعرّف'
  ],
  'AppsMenu.SelectFeature': [
    '请选择功能，可搜索名称或编码',
    'Search features by name or code',
    'ابحث عن وظيفة بالاسم أو الرمز'
  ],
  'AppsMenu.Unnamed': ['未命名功能', 'Unnamed feature', 'وظيفة بلا اسم'],
  'AppsMenu.Missing': ['不存在或已删除', 'Missing or deleted', 'غير موجود أو محذوف'],
  'AppsMenu.FeatureFailed': ['功能加载失败', 'Could not load features', 'تعذر تحميل الوظائف'],
  'AppsMenu.FeatureEmpty': ['未找到匹配的功能', 'No matching features', 'لا توجد وظائف مطابقة'],
  'AppsMenu.FeatureRetained': [
    '功能加载失败，已保留原值。',
    'Could not load features. The original value was kept.',
    'تعذر تحميل الوظائف. تم الاحتفاظ بالقيمة الأصلية.'
  ],
  'AppsMenu.FeatureMissing': [
    '功能不存在或已删除，已保留原值；可清空或重新选择。',
    'Feature unavailable. The original value was kept. Clear it or select another feature.',
    'الوظيفة غير متاحة. تم الاحتفاظ بالقيمة الأصلية. يمكنك مسحها أو اختيار وظيفة أخرى.'
  ],
  'AppsMenu.ChangeIcon': ['更换图标', 'Change icon', 'تغيير الأيقونة'],
  'AppsMenu.UnknownIcon': [
    '未识别图标，重新选择',
    'Unknown icon. Select another.',
    'أيقونة غير معروفة. اختر أيقونة أخرى.'
  ],
  'AppsMenu.SelectIcon': ['请选择图标', 'Select an icon', 'اختر أيقونة'],
  'AppsMenu.IconTitle': ['选择图标', 'Choose an icon', 'اختيار أيقونة'],
  'AppsMenu.IconSearch': ['搜索图标', 'Search icons', 'البحث عن أيقونات'],
  'AppsMenu.IconHint': [
    '搜索英文名称或中文关键词，如 user、用户、锁',
    'Search by English name or Chinese keyword, e.g. user or lock',
    'ابحث بالاسم الإنجليزي أو بكلمة صينية، مثل user أو lock'
  ],
  'AppsMenu.All': ['全部', 'All', 'الكل'],
  'AppsMenu.Outlined': ['线性', 'Outlined', 'محددة'],
  'AppsMenu.Filled': ['实心', 'Filled', 'ممتلئة'],
  'AppsMenu.TwoTone': ['双色', 'Two-tone', 'ثنائية اللون'],
  'AppsMenu.IconList': ['图标候选列表', 'Available icons', 'الأيقونات المتاحة'],
  'AppsMenu.IconEmpty': ['未找到匹配的图标', 'No matching icons', 'لا توجد أيقونات مطابقة'],
  'AppsMenu.AppFailed': ['应用加载失败', 'Could not load applications', 'تعذر تحميل التطبيقات'],
  'AppsMenu.AppEmpty': ['未找到匹配的应用', 'No matching applications', 'لا توجد تطبيقات مطابقة'],
  'AppsMenu.AppLoading': ['正在加载应用…', 'Loading applications…', 'جارٍ تحميل التطبيقات…'],
  'AppsMenu.AppMore': ['加载更多应用', 'Load more applications', 'تحميل المزيد من التطبيقات'],
  'AppsMenu.AppCount': [
    '已加载全部 {count} 个应用',
    'All {count} applications loaded',
    'تم تحميل جميع التطبيقات وعددها {count}'
  ],
  'AppsMenu.AppRetained': [
    '当前应用名称加载失败，已保留原值。',
    'Could not load the application name. The original value was kept.',
    'تعذر تحميل اسم التطبيق. تم الاحتفاظ بالقيمة الأصلية.'
  ],
  'AppsMenu.RetryName': ['重试名称加载', 'Retry loading name', 'إعادة تحميل الاسم'],
  'AppsMenu.AppMissing': [
    '应用不存在或已删除，已保留原值；可清空或重新选择。',
    'Application unavailable. The original value was kept. Clear it or select another application.',
    'التطبيق غير متاح. تم الاحتفاظ بالقيمة الأصلية. يمكنك مسحها أو اختيار تطبيق آخر.'
  ],
  'AppsMenu.NameFailed': ['名称加载失败', 'Could not load name', 'تعذر تحميل الاسم'],
  'AppsMenu.Loading': ['正在加载', 'Loading', 'جارٍ التحميل'],
  'AppsMenu.Cycle': [
    '自身或上级存在循环关系',
    'Cycle in the parent chain',
    'حلقة في تسلسل القوائم'
  ],
  'AppsMenu.MissingAncestor': [
    '自身或上级的父节点不存在或已删除',
    'Parent missing or deleted',
    'القائمة الأم غير موجودة أو محذوفة'
  ],
  'AppsMenu.InvalidAncestor': [
    '自身或上级的父级编号无效',
    'Invalid parent ID',
    'معرّف القائمة الأم غير صالح'
  ],
  'AppsMenu.Self': [
    '自身或上级指向自己',
    'An item is its own parent',
    'العنصر يشير إلى نفسه كعنصر أب'
  ],
  'AppsMenu.CrossApp': [
    '自身或上级存在跨应用父子关系',
    'Parent belongs to another application',
    'القائمة الأم تابعة لتطبيق آخر'
  ]
} as const
