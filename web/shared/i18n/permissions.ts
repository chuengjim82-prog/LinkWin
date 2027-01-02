export const permissions = {
  'CrudInfo.Check': ['权限检查', 'Permission check', 'فحص الصلاحيات'],
  'CrudInfo.CheckAgain': ['重新检查', 'Check again', 'إعادة الفحص'],
  'CrudInfo.Checking': ['正在核对权限配置', 'Checking permissions', 'جارٍ فحص إعدادات الصلاحيات'],
  'CrudInfo.CheckFailed': [
    '检查失败，请确认服务已更新且具备功能列表查询权限。',
    'Check failed. Verify the service version and permission to view the function list.',
    'فشل الفحص. تحقق من تحديث الخدمة وصلاحية عرض قائمة الوظائف.'
  ],
  'CrudInfo.CheckFilter': ['筛选应用', 'Filter apps', 'تصفية التطبيقات'],
  'CrudInfo.CheckType': ['检查类型', 'Check type', 'نوع الفحص'],
  'CrudInfo.CheckTypes': ['全部类型', 'All types', 'كل الأنواع'],
  'CrudInfo.CheckSearch': [
    '搜索路径、功能、角色或菜单编码',
    'Search paths, functions, roles or menu codes',
    'ابحث عن مسار أو وظيفة أو دور أو رمز قائمة'
  ],
  'CrudInfo.CheckNote': [
    '仅检查配置，不修改授权。公开菜单和登录后的选项查询免绑定，报价和海运订单接口暂不检查。未映射不代表允许访问。',
    'This check does not change permissions. Public menus and option queries after sign-in need no binding. Quote and sea order APIs are excluded. Missing mappings do not imply access.',
    'يفحص الإعدادات دون تغيير الصلاحيات. لا تحتاج القوائم العامة واستعلامات الخيارات بعد الدخول إلى ربط. لا يشمل الفحص واجهات عروض الأسعار وطلبات الشحن البحري. غياب الربط لا يعني السماح بالوصول.'
  ],
  'CrudInfo.CheckIncomplete': ['接口检查未完成', 'API check incomplete', 'لم يكتمل فحص الواجهات'],
  'CrudInfo.CheckEmpty': ['没有匹配的检查项', 'No matching checks', 'لا توجد فحوص مطابقة'],
  'CrudInfo.CheckClean': [
    '当前检查范围内未发现问题',
    'No issues found in this scope',
    'لم يتم العثور على مشاكل في هذا النطاق'
  ],
  'CrudInfo.CheckBase': ['管理后台', 'Administration', 'لوحة الإدارة'],
  'CrudInfo.CheckBzss': ['业务系统', 'Business System', 'نظام الأعمال'],
  'CrudInfo.CheckFinance': ['财务系统', 'Finance System', 'النظام المالي'],
  'CrudInfo.CheckUnknown': ['所属应用未知', 'Unknown application', 'تطبيق غير معروف'],
  'CrudInfo.Check_unavailable': [
    '清单未接入',
    'API inventory unavailable',
    'قائمة الواجهات غير متاحة'
  ],
  'CrudInfo.Help_unavailable': [
    '未完成接口比对。请检查对应服务和接口清单配置。',
    'Comparison incomplete. Check the service and its API inventory settings.',
    'لم تكتمل المقارنة. تحقق من الخدمة وإعدادات قائمة الواجهات.'
  ],
  'CrudInfo.Check_duplicate': ['重复映射', 'Duplicate mapping', 'ربط مكرر'],
  'CrudInfo.Help_duplicate': [
    '核对同一应用内的关联功能。当前需同时拥有这些权限。',
    'Review the linked functions in this app. All these permissions are currently required.',
    'راجع الوظائف المرتبطة في التطبيق. جميع هذه الصلاحيات مطلوبة حاليًا.'
  ],
  'CrudInfo.Check_orphan': ['接口缺少所属功能', 'API has no parent function', 'واجهة بلا وظيفة'],
  'CrudInfo.Help_orphan': [
    '核对接口记录和所属应用，重新关联有效功能。',
    'Check the endpoint and its app, then link it to a valid function.',
    'تحقق من الواجهة وتطبيقها ثم اربطها بوظيفة صالحة.'
  ],
  'CrudInfo.Check_stale': ['接口未找到', 'Endpoint not found', 'تعذر العثور على الواجهة'],
  'CrudInfo.Help_stale': [
    '核对服务版本、请求方法和路径，确认是否需要更新映射。',
    'Check the service version, HTTP method and path before updating the mapping.',
    'تحقق من إصدار الخدمة وطريقة الطلب والمسار قبل تحديث الربط.'
  ],
  'CrudInfo.Check_missing': ['接口未映射', 'Unmapped endpoint', 'واجهة غير مرتبطة'],
  'CrudInfo.Help_missing': [
    '确认是否需要功能授权。公共接口或独立策略保护的接口可单独评估。',
    'Check whether a function permission is required. Assess public endpoints and those protected by separate policies individually.',
    'تحقق من الحاجة إلى صلاحية وظيفة. راجع الواجهات العامة والمحميّة بسياسات مستقلة كلًا على حدة.'
  ],
  'CrudInfo.Check_brokenMenu': ['菜单绑定失效', 'Invalid menu binding', 'ربط القائمة غير صالح'],
  'CrudInfo.Help_brokenMenu': [
    '在菜单管理中重新选择本应用的有效功能。',
    'Select a valid function in this app in Menu management.',
    'اختر وظيفة صالحة لهذا التطبيق في إدارة القوائم.'
  ],
  'CrudInfo.Check_menu': ['菜单未绑定', 'Unbound menu', 'قائمة غير مرتبطة'],
  'CrudInfo.Help_menu': [
    '在菜单管理中绑定页面查询功能，或确认是否为公开菜单。',
    'Link the page query function in Menu management or verify the menu is public.',
    'اربط وظيفة الاستعلام عن الصفحة في إدارة القوائم أو تحقق من أن القائمة عامة.'
  ],
  'CrudInfo.Check_brokenData': ['数据资源失效', 'Invalid data resource', 'مورد بيانات غير صالح'],
  'CrudInfo.Help_brokenData': [
    '在功能列表中重新选择同一应用的有效数据资源。',
    'Select a valid resource from the same app in the function list.',
    'اختر موردًا صالحًا من التطبيق نفسه في قائمة الوظائف.'
  ],
  'CrudInfo.Check_scope': ['数据范围未启用', 'Data scope disabled', 'نطاق البيانات غير مفعّل'],
  'CrudInfo.Help_scope': [
    '当前未配置数据范围限制。如需隔离，先配置数据角色和规则，再绑定资源。',
    'No data scope restrictions are configured. To restrict access, set up data roles and rules before linking resources.',
    'لا توجد قيود لنطاق البيانات. لتقييد الوصول أعدّ أدوار البيانات وقواعدها قبل ربط الموارد.'
  ],
  'CrudInfo.Check_brokenRole': ['角色关联失效', 'Invalid role binding', 'ربط الدور غير صالح'],
  'CrudInfo.Help_brokenRole': [
    '核对角色功能关联中的失效功能或跨应用绑定。',
    'Check role assignments for invalid functions and cross-app links.',
    'تحقق من وجود وظائف غير صالحة أو روابط بين التطبيقات في تعيينات الدور.'
  ],
  'CrudInfo.Check_emptyRole': [
    '角色没有有效功能',
    'Role has no active functions',
    'دور بلا وظائف فعالة'
  ],
  'CrudInfo.Help_emptyRole': [
    '检查该角色是否仍需启用，并按岗位需要分配功能。',
    'Check whether the role is still needed and assign functions based on job responsibilities.',
    'تحقق من الحاجة إلى إبقاء الدور مفعّلًا وعيّن الوظائف حسب مسؤوليات العمل.'
  ],
  'CrudInfo.Title': ['功能', 'Feature', 'وظيفة'],
  'CrudInfo.Manage': ['功能管理', 'Manage features', 'إدارة الوظائف'],
  'CrudInfo.dataInfoId': ['数据资源', 'Data resource', 'مورد البيانات'],
  'CrudInfo.appsId': ['应用', 'Application', 'التطبيق'],
  'CrudInfo.parentId': ['上级', 'Parent', 'العنصر الأب'],
  'CrudInfo.names': ['功能名称', 'Feature name', 'اسم الوظيفة'],
  'CrudInfo.crudCode': ['功能编码', 'Feature code', 'رمز الوظيفة'],
  'CrudInfo.crudType': ['功能类型', 'Feature type', 'نوع الوظيفة'],
  'CrudInfo.sortIndex': ['排序', 'Sort order', 'ترتيب العرض'],
  'CrudInfo.remark': ['备注', 'Remarks', 'ملاحظات'],
  'CrudInfo.Menu': ['菜单', 'Menu', 'قائمة'],
  'CrudInfo.Page': ['页面', 'Page', 'صفحة'],
  'CrudInfo.Action': ['操作', 'Action', 'إجراء'],
  'CrudInfo.Root': ['顶级功能', 'Top-level feature', 'وظيفة رئيسية'],
  'CrudInfo.ResourceHint': [
    '无业务数据资源时留空。',
    'Leave blank if no data resource applies.',
    'اترك الحقل فارغًا إذا لم ينطبق أي مورد بيانات.'
  ],
  'CrudInfo.SelectResource': [
    '请选择数据资源，可搜索名称或编号',
    'Search data resources by name or ID',
    'ابحث عن مورد بيانات بالاسم أو المعرّف'
  ],
  'CrudInfo.ResourceEmpty': [
    '未找到匹配的数据资源',
    'No matching data resources',
    'لا توجد موارد بيانات مطابقة'
  ],
  'CrudInfo.ResourceFailed': [
    '数据资源加载失败',
    'Could not load data resources',
    'تعذر تحميل موارد البيانات'
  ],
  'CrudInfo.ResourceKept': [
    '数据资源加载失败，已保留原值。',
    'Could not load data resources. The original value was kept.',
    'تعذر تحميل موارد البيانات. تم الاحتفاظ بالقيمة الأصلية.'
  ],
  'CrudInfo.ResourceMissing': [
    '数据资源不存在或已删除，已保留原值；可清空或重新选择。',
    'Resource unavailable. The original value was kept. Clear it or select another resource.',
    'المورد غير متاح. تم الاحتفاظ بالقيمة الأصلية. يمكنك مسحها أو اختيار مورد آخر.'
  ],
  'CrudInfo.ResourceLabel': ['{name}（编号：{id}）', '{name} (ID: {id})', '{name} (المعرّف: {id})'],
  'CrudInfo.ResourceUnnamed': ['未命名数据资源', 'Unnamed data resource', 'مورد بيانات بلا اسم'],
  'CrudInfo.ResourceLoading': [
    '数据资源正在加载（编号：{id}）',
    'Loading data resource (ID: {id})',
    'جارٍ تحميل مورد البيانات (المعرّف: {id})'
  ],
  'CrudInfo.ResourceError': [
    '数据资源加载失败（编号：{id}）',
    'Could not load data resource (ID: {id})',
    'تعذر تحميل مورد البيانات (المعرّف: {id})'
  ],
  'CrudInfo.ResourceGone': [
    '数据资源不存在（编号：{id}）',
    'Data resource not found (ID: {id})',
    'مورد البيانات غير موجود (المعرّف: {id})'
  ],
  'CrudItem.Add': ['新增接口', 'Add endpoint', 'إضافة واجهة'],
  'CrudItem.Edit': ['编辑接口', 'Edit endpoint', 'تعديل الواجهة'],
  'CrudItem.Remove': ['删除接口', 'Delete endpoint', 'حذف الواجهة'],
  'CrudItem.NoAccess': [
    '无功能列表访问权限',
    'No access to the feature list',
    'لا تملك صلاحية عرض الوظائف'
  ],
  'CrudItem.Title': ['功能接口', 'Feature endpoint', 'واجهة وظيفة'],
  'CrudItem.Manage': ['功能接口管理', 'Manage feature endpoints', 'إدارة واجهات الوظائف'],
  'CrudItem.crudInfoId': ['功能', 'Feature', 'الوظيفة'],
  'CrudItem.parentId': ['上级', 'Parent', 'العنصر الأب'],
  'CrudItem.method': ['方法', 'HTTP method', 'طريقة HTTP'],
  'CrudItem.action': ['业务动作', 'Business action', 'إجراء العمل'],
  'CrudItem.apiPath': ['接口路径', 'API path', 'مسار الواجهة'],
  'CrudItem.remark': ['备注', 'Remarks', 'ملاحظات'],
  'CrudItem.Root': ['顶级功能接口', 'Top-level endpoint', 'واجهة رئيسية'],
  'CrudItem.MethodHint': ['请选择方法', 'Select an HTTP method', 'اختر طريقة HTTP'],
  'CrudItem.Legacy': ['{method}（历史值）', '{method} (legacy)', '{method} (قيمة سابقة)'],
  'CrudItem.PathHint': [
    '填写接口模板，例如 /api/basc/company/{id}，不含网关前缀和查询参数。',
    'Enter a route template such as /api/basc/company/{id} without the gateway prefix or query parameters.',
    'أدخل قالب المسار مثل /api/basc/company/{id} دون بادئة البوابة أو معاملات الاستعلام.'
  ],
  'CrudItem.ActionHint': [
    '常用动作包括 query、create、edit、delete。',
    'Common actions include query, create, edit and delete.',
    'تشمل الإجراءات الشائعة query وcreate وedit وdelete.'
  ],
  'DataInfo.Title': ['数据资源', 'Data resource', 'مورد بيانات'],
  'DataInfo.Manage': ['数据资源管理', 'Manage data resources', 'إدارة موارد البيانات'],
  'DataInfo.appsId': ['应用', 'Application', 'التطبيق'],
  'DataInfo.parentId': ['上级', 'Parent', 'العنصر الأب'],
  'DataInfo.names': ['资源名称', 'Resource name', 'اسم المورد'],
  'DataInfo.dataCode': ['资源编码', 'Resource code', 'رمز المورد'],
  'DataInfo.dataType': ['资源类型', 'Resource type', 'نوع المورد'],
  'DataInfo.sortIndex': ['排序', 'Sort order', 'ترتيب العرض'],
  'DataInfo.remark': ['备注', 'Remarks', 'ملاحظات'],
  'DataInfo.Root': ['顶级数据资源', 'Top-level data resource', 'مورد بيانات رئيسي'],
  'DataInfo.Directory': ['目录', 'Directory', 'مجلد'],
  'DataInfo.Resource': ['数据资源', 'Data resource', 'مورد بيانات'],
  'DataInfo.Source': ['来源', 'Source', 'المصدر'],
  'DataInfo.System': ['系统预设', 'System preset', 'مُعدّ مسبقًا من النظام'],
  'DataInfo.Custom': ['自定义', 'Custom', 'مخصص'],
  'DataInfo.ReadOnly': [
    '系统预设资源只读',
    'System resources are read-only',
    'موارد النظام للقراءة فقط'
  ]
} as const
