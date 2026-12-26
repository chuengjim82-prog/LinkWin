export const permissions = {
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
    '填写接口模板，例如 /api/basc/companies/{id}，不含网关前缀和查询参数。',
    'Enter a route template such as /api/basc/companies/{id} without the gateway prefix or query parameters.',
    'أدخل قالب المسار مثل /api/basc/companies/{id} دون بادئة البوابة أو معاملات الاستعلام.'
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
