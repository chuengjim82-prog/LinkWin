export const rolePermissions = {
  'RolePermission.Members': ['角色成员', 'Role members', 'أعضاء الدور'],
  'RolePermission.AddMember': ['添加成员', 'Add member', 'إضافة عضو'],
  'RolePermission.Remove': ['移除', 'Remove', 'إزالة'],
  'RolePermission.Start': ['开始日期', 'Start date', 'تاريخ البدء'],
  'RolePermission.End': ['结束日期', 'End date', 'تاريخ الانتهاء'],
  'RolePermission.Unlimited': ['不限', 'No limit', 'بلا حدود'],
  'RolePermission.Period': ['{start} 至 {end}', '{start} to {end}', 'من {start} إلى {end}'],
  'RolePermission.Expired': ['已过期', 'Expired', 'منتهي الصلاحية'],
  'RolePermission.Pending': ['未生效', 'Not yet active', 'لم يبدأ السريان'],
  'RolePermission.Review': ['核对并保存', 'Review and save', 'مراجعة وحفظ'],
  'RolePermission.Confirm': ['确认保存', 'Confirm and save', 'تأكيد الحفظ'],
  'RolePermission.Back': ['返回编辑', 'Back to editing', 'العودة للتعديل'],
  'RolePermission.All': ['全部功能', 'All functions', 'كل الوظائف'],
  'RolePermission.Granted': ['已授权', 'Granted', 'ممنوح'],
  'RolePermission.Denied': ['未授权', 'Not granted', 'غير ممنوح'],
  'RolePermission.NoMatch': ['没有匹配的功能', 'No matching functions', 'لا توجد وظائف مطابقة'],
  'RolePermission.AllMatches': ['全选匹配项', 'Select matches', 'تحديد كل النتائج'],
  'RolePermission.SelectAll': ['全选', 'Select all', 'تحديد الكل'],
  'RolePermission.Scope': ['数据范围', 'Data scope', 'نطاق البيانات'],
  'RolePermission.Self': ['本人', 'Self', 'المستخدم نفسه'],
  'RolePermission.Department': ['本部门', 'My department', 'قسمي'],
  'RolePermission.DepartmentTree': [
    '本部门及下级',
    'My department and subdepartments',
    'قسمي والأقسام التابعة له'
  ],
  'RolePermission.Company': ['本公司', 'My company', 'شركتي'],
  'RolePermission.Companies': ['指定公司', 'Selected companies', 'شركات محددة'],
  'RolePermission.Departments': ['指定部门', 'Selected departments', 'أقسام محددة'],
  'RolePermission.Employees': ['指定员工', 'Selected employees', 'موظفون محددون'],
  'RolePermission.AllData': ['全部数据', 'All data', 'كل البيانات'],
  'RolePermission.Children': [
    '（含下级）',
    ' (including subdepartments)',
    ' (بما فيها الأقسام التابعة)'
  ],
  'RolePermission.Enabled': ['启用', 'Enabled', 'مفعّل'],
  'RolePermission.Disabled': ['停用', 'Disabled', 'معطّل'],
  'CrudRole.Assign': ['分配功能', 'Assign functions', 'تعيين الوظائف'],
  'CrudRole.AdminOnly': [
    '内置系统管理员仅允许调整功能权限',
    'Only function permissions can be changed for the built-in system administrator.',
    'يمكن تعديل صلاحيات الوظائف فقط لمسؤول النظام المدمج.'
  ],
  'CrudRole.Lookup': ['列表引用', 'List lookup', 'الاستعلام من القوائم'],
  'CrudRole.Grant': ['授权维护', 'Manage permissions', 'إدارة الصلاحيات'],
  'CrudRole.Inspect': ['权限诊断', 'Check permissions', 'فحص الصلاحيات'],
  'CrudRole.Disconnect': ['强制下线', 'Force sign-out', 'فرض تسجيل الخروج'],
  'CrudRole.Dashboard': ['日志看板', 'Log dashboard', 'لوحة السجلات'],
  'CrudRole.Purge': ['彻底删除', 'Delete permanently', 'حذف نهائي'],
  'CrudRole.Download': ['下载', 'Download', 'تنزيل'],
  'CrudRole.Access': ['菜单访问', 'Menu access', 'الوصول إلى القائمة'],
  'CrudRole.Hidden': ['（隐藏）', ' (hidden)', ' (مخفي)'],
  'CrudRole.Public': ['（公开菜单）', ' (public menu)', ' (قائمة عامة)'],
  'CrudRole.Unlinked': ['未关联菜单', 'No linked menu', 'بلا قائمة مرتبطة'],
  'CrudRole.Fee': ['引用费用项目', 'Look up fee items', 'استعلام عن بنود الرسوم'],
  'CrudRole.Income': [
    '引用业务收支定义',
    'Look up business income and expense definitions',
    'استعلام عن تعريفات الإيرادات والمصروفات التشغيلية'
  ],
  'CrudRole.Kind': ['引用业务类型', 'Look up business types', 'استعلام عن أنواع الأعمال'],
  'CrudRole.Type': [
    '引用业务子类',
    'Look up business subtypes',
    'استعلام عن أنواع الأعمال الفرعية'
  ],
  'CrudRole.Product': ['引用产品服务', 'Look up product services', 'استعلام عن خدمات المنتجات'],
  'CrudRole.Service': ['引用基础服务', 'Look up base services', 'استعلام عن الخدمات الأساسية'],
  'CrudRole.State': ['授权状态', 'Permission status', 'حالة الصلاحية'],
  'CrudRole.Search': [
    '搜索菜单、功能或编码',
    'Search menus, functions or codes',
    'البحث في القوائم والوظائف والرموز'
  ],
  'CrudRole.Match': ['匹配', 'Matches', 'النتائج'],
  'CrudRole.Help': [
    '菜单访问包含页面查询。勾选新增、编辑或删除会自动勾选菜单访问。首次勾选菜单访问会带上列表引用，列表引用可单独调整。',
    'Menu access includes page queries. Adding, editing or deleting requires menu access and selects it automatically. Selecting menu access for the first time also selects list lookups, which you can adjust separately.',
    'يشمل الوصول إلى القائمة الاستعلام في الصفحة. يُحدّد الوصول تلقائيًا عند اختيار الإضافة أو التعديل أو الحذف. عند اختياره لأول مرة تُحدّد استعلامات القوائم أيضًا ويمكن تعديلها بشكل مستقل.'
  ],
  'CrudRole.HelpTitle': ['授权说明', 'About permissions', 'شرح الصلاحيات'],
  'CrudRole.Expand': ['全部展开', 'Expand all', 'توسيع الكل'],
  'CrudRole.Collapse': ['全部收起', 'Collapse all', 'طي الكل'],
  'CrudRole.List': ['权限列表', 'Permissions', 'قائمة الصلاحيات'],
  'CrudRole.Missing': ['缺少列表引用', 'Missing list lookups', 'استعلامات القوائم الناقصة'],
  'CrudRole.Group': ['全选本组', 'Select group', 'تحديد المجموعة'],
  'CrudRole.Menu': ['全选菜单', 'Select menu', 'تحديد القائمة'],
  'CrudRole.Full': [
    '当前应用的功能已全部授权',
    'All functions in this app are granted',
    'تم منح جميع وظائف التطبيق'
  ],
  'CrudRole.None': ['尚未授权任何功能', 'No functions granted yet', 'لم تُمنح أي وظائف بعد'],
  'CrudRole.RevokeTitle': [
    '同时撤销下属操作权限？',
    'Also revoke the related action permissions?',
    'هل تريد أيضًا إلغاء صلاحيات الإجراءات التابعة؟'
  ],
  'CrudRole.Keep': ['保留操作权限', 'Keep action permissions', 'الاحتفاظ بصلاحيات الإجراءات'],
  'CrudRole.Revoke': ['同时撤销', 'Revoke both', 'إلغاء كليهما'],
  'CrudRole.RevokeHelp': [
    '取消菜单访问后，保留的操作仍有对应的接口权限。同时撤销仅影响下列操作，不会额外撤销列表引用。',
    'After menu access is removed, retained actions still allow the corresponding API calls. Revoking both affects only the actions below and keeps list lookups intact.',
    'بعد إلغاء الوصول إلى القائمة تبقى صلاحيات الواجهات للإجراءات المحتفظ بها. يقتصر الإلغاء المشترك على الإجراءات التالية ولا يؤثر في استعلامات القوائم.'
  ],
  'CrudRole.DiscardAsk': [
    '放弃尚未保存的授权变更？',
    'Discard unsaved permission changes?',
    'هل تريد تجاهل تغييرات الصلاحيات غير المحفوظة؟'
  ],
  'CrudRole.Discard': ['放弃变更', 'Discard changes', 'تجاهل التغييرات'],
  'CrudRole.Continue': ['继续编辑', 'Keep editing', 'متابعة التعديل'],
  'CrudRole.Saved': [
    '已保存 {count} 项变更',
    'Changes saved: {count}',
    'التغييرات المحفوظة: {count}'
  ],
  'CrudRole.Summary': [
    '新增功能 {added} · 撤销 {removed} · 成员变更 {members}',
    'Functions added {added} · Revoked {removed} · Member changes {members}',
    'الوظائف المضافة {added} · الملغاة {removed} · تغييرات الأعضاء {members}'
  ],
  'CrudRole.Authorization': ['角色授权', 'Role permissions', 'صلاحيات الدور'],
  'CrudRole.Inactive': [
    '角色已停用，保存的配置将在启用后生效',
    'This role is disabled. Saved settings will apply when enabled.',
    'الدور معطّل. تسري الإعدادات المحفوظة عند تفعيله.'
  ],
  'CrudRole.InvalidDates': [
    '成员结束日期不能早于开始日期',
    'Membership cannot end before it starts',
    'لا يمكن أن تنتهي العضوية قبل بدئها'
  ],
  'CrudRole.Functions': [
    '功能权限（{granted}/{total}）',
    'Function permissions ({granted}/{total})',
    'صلاحيات الوظائف ({granted}/{total})'
  ],
  'CrudRole.Confirm': ['确认授权变更', 'Confirm permission changes', 'تأكيد تغييرات الصلاحيات'],
  'CrudRole.Add': ['新增功能', 'Add function', 'إضافة وظيفة'],
  'CrudRole.Remove': ['撤销功能', 'Revoke function', 'إلغاء وظيفة'],
  'CrudRole.UpdatePeriod': ['更新有效期', 'Update validity period', 'تحديث فترة الصلاحية'],
  'CrudRole.RemoveMember': ['移除成员', 'Remove member', 'إزالة عضو'],
  'CrudRole.Auto': [
    '成员及有效期由「应用授权」中的「应用管理员」自动同步。',
    'Members and validity periods sync automatically from App administrators in App access.',
    'تتم مزامنة الأعضاء وفترات الصلاحية تلقائيًا من مسؤولي التطبيق في صلاحيات التطبيقات.'
  ],
  'CrudRole.MemberHelp': [
    '添加角色不会开通应用访问权限。起止日期包含当天，留空表示不限。',
    'Assigning a role does not grant app access. Both dates are inclusive. Leave a date blank for no limit.',
    'لا يمنح تعيين الدور حق الوصول للتطبيق. يشمل النطاق يومي البدء والانتهاء. اترك التاريخ فارغًا لعدم تقييده.'
  ],
  'CrudRole.SelectMember': [
    '按账号或姓名选择成员',
    'Select a member by account or name',
    'اختر عضوًا بالحساب أو الاسم'
  ],
  'CrudRole.NoMembers': ['尚未添加成员', 'No members added', 'لم تتم إضافة أعضاء'],
  'CrudRole.User': ['用户 #{id}', 'User #{id}', 'مستخدم رقم {id}'],
  'CrudRole.Unavailable': ['账号不可用', 'Account unavailable', 'الحساب غير متاح'],
  'CrudRole.Invalid': ['有效期错误', 'Invalid validity period', 'فترة صلاحية غير صحيحة'],
  'CrudRole.Valid': ['有效期内', 'Valid', 'ساري المفعول'],
  'DataRole.Invalid': ['已失效 #{id}', 'Inactive #{id}', 'غير صالح رقم {id}'],
  'DataRole.Saved': [
    '已保存 {count} 项资源规则',
    'Resource rules saved: {count}',
    'قواعد الموارد المحفوظة: {count}'
  ],
  'DataRole.Removed': ['已移除', 'Removed', 'تمت الإزالة'],
  'DataRole.Dates': [
    '开始日期不能晚于结束日期',
    'Start date cannot be after end date',
    'لا يمكن أن يكون تاريخ البدء بعد تاريخ الانتهاء'
  ],
  'DataRole.Authorization': ['数据授权', 'Data permissions', 'صلاحيات البيانات'],
  'DataRole.Inactive': [
    '角色已停用，授权暂不生效',
    'This role is disabled. Permissions are inactive.',
    'الدور معطّل وصلاحياته غير سارية حاليًا'
  ],
  'DataRole.Batch': ['批量设置范围', 'Set scopes in bulk', 'تعيين النطاقات دفعة واحدة'],
  'DataRole.AppUser': ['应用用户', 'App user', 'مستخدم التطبيق'],
  'DataRole.SelectUser': [
    '选择已关联该应用的用户',
    'Select a user linked to this app',
    'اختر مستخدمًا مرتبطًا بالتطبيق'
  ],
  'DataRole.Resource': ['数据资源', 'Data resource', 'مورد البيانات'],
  'DataRole.Required': [
    '请至少选择一个资源',
    'Select at least one resource',
    'اختر موردًا واحدًا على الأقل'
  ],
  'DataRole.SelectResource': [
    '选择当前应用的数据资源',
    'Select a resource in this app',
    'اختر مورد بيانات من التطبيق'
  ],
  'DataRole.Scope': ['范围', 'Scope', 'النطاق'],
  'DataRole.Targets': ['指定对象', 'Selected targets', 'العناصر المحددة'],
  'DataRole.Children': [
    '以下部门同时包含下级',
    'Include subdepartments for these departments',
    'تضمين الأقسام التابعة للأقسام التالية'
  ],
  'DataRole.NoMembers': ['尚未分配成员', 'No members assigned', 'لم يتم تعيين أعضاء'],
  'DataRole.NoScopes': ['尚未配置范围', 'No scopes configured', 'لم يتم إعداد نطاقات'],
  'DataRole.Disabled': ['（已停用）', ' (disabled)', ' (معطّل)'],
  'DataRole.Remove': ['确定移除此授权？', 'Remove this permission?', 'هل تريد إزالة هذه الصلاحية؟'],
  'DataRole.Confirm': ['确认数据范围', 'Confirm data scope', 'تأكيد نطاق البيانات'],
  'DataRole.Count': [
    '新增 {added} 项，替换 {replaced} 项',
    'Add {added}, replace {replaced}',
    'إضافة {added} واستبدال {replaced}'
  ],
  'DataRole.Explanation': [
    '只替换相同类型的规则及其明细。其他范围继续生效，最终可见数据取各项授权的并集。',
    'Only rules of the same type and their details are replaced. Other scopes remain active. Users see all data granted by any active rule.',
    'تُستبدل فقط القواعد من النوع نفسه وتفاصيلها. تبقى النطاقات الأخرى سارية وتظهر جميع البيانات التي تمنحها أي قاعدة سارية.'
  ],
  'DataRole.Replace': ['替换', 'Replace', 'استبدال'],
  'DataRole.Old': ['原设置', 'Previous settings', 'الإعدادات السابقة'],
  'DataRole.KeepAll': [
    '保留已启用的全部数据权限',
    'Keep active access to all data',
    'الإبقاء على صلاحية الوصول المفعّلة لكل البيانات'
  ],
  'DataRole.Existing': ['已有同类规则', 'Rule of this type exists', 'توجد قاعدة من هذا النوع'],
  'DataRole.Search': [
    '搜索目录、资源名称或编码',
    'Search folders, resource names or codes',
    'البحث في المجلدات وأسماء الموارد ورموزها'
  ],
  'DataRole.Selected': ['已选 {count} 项', 'Selected: {count}', 'المحدد: {count}'],
  'DataRole.Deselect': ['取消匹配项', 'Deselect matches', 'إلغاء تحديد النتائج'],
  'DataRole.Clear': ['清空选择', 'Clear selection', 'مسح التحديد'],
  'DataRole.NoMatches': ['未找到匹配的资源', 'No matching resources', 'لا توجد موارد مطابقة'],
  'DataRole.NoResources': [
    '当前应用尚未配置数据资源',
    'No data resources configured for this app',
    'لم يتم إعداد موارد بيانات لهذا التطبيق'
  ],
  'User.DiagRestricted': ['受限操作', 'Restricted actions', 'الإجراءات المقيّدة'],
  'User.DiagSearch': [
    '功能、角色或接口路径',
    'Function, role or API path',
    'الوظيفة أو الدور أو مسار الواجهة'
  ],
  'User.DiagTotal': ['共 {count} 项', 'Total: {count}', 'المجموع: {count}'],
  'User.DiagSource': ['授权来源', 'Granted by', 'مصدر الصلاحية'],
  'User.DiagAdmin': ['系统管理员', 'System administrator', 'مسؤول النظام'],
  'User.DiagNoRole': ['没有关联角色', 'No linked role', 'لا يوجد دور مرتبط'],
  'User.DiagResource': ['关联资源', 'Linked resource', 'المورد المرتبط'],
  'User.DiagNoApi': ['未直接绑定接口', 'No API directly linked', 'لا توجد واجهة مرتبطة مباشرة'],
  'User.DiagAllowed': ['通过', 'Allowed', 'مسموح'],
  'User.DiagDenied': ['拒绝', 'Denied', 'مرفوض'],
  'User.DiagNoRules': ['未配置范围规则', 'No scope rules configured', 'لم يتم إعداد قواعد النطاق'],
  'User.DiagUnknown': ['未知范围', 'Unknown scope', 'نطاق غير معروف'],
  'User.DiagInvalid': ['（无有效明细）', ' (no valid entries)', ' (لا توجد تفاصيل صالحة)'],
  'User.DiagRuleOff': ['规则停用', 'Rule disabled', 'القاعدة معطّلة'],
  'User.DiagEmpty': ['没有分配角色', 'No roles assigned', 'لم يتم تعيين أدوار'],
  'User.DiagNoApps': [
    '没有可访问的应用，请在上方选择应用排查',
    'No accessible apps. Select an app above to investigate.',
    'لا توجد تطبيقات متاحة. اختر تطبيقًا أعلاه للفحص.'
  ],
  'User.DiagExternal': [
    '外部应用仅显示授权配置',
    'Only configured permissions are shown for external apps',
    'تظهر الصلاحيات المعدّة فقط للتطبيقات الخارجية'
  ],
  'User.DiagUnavailable': ['当前应用不可访问', 'App inaccessible', 'التطبيق غير متاح'],
  'User.DiagConfig': [
    '以下为角色配置，不代表当前可用权限。',
    'These role settings may differ from effective permissions.',
    'قد تختلف إعدادات الأدوار التالية عن الصلاحيات الفعلية.'
  ],
  'User.DiagHelp': [
    '接口检查显示功能授权结果。实际请求还需满足数据范围和业务条件。',
    'API checks show function permissions. Requests must also meet data scope and business conditions.',
    'تعرض فحوص الواجهات صلاحيات الوظائف. يجب أن تستوفي الطلبات أيضًا شروط نطاق البيانات والعمل.'
  ],
  'User.DiagMenus': ['可见菜单', 'Visible menus', 'القوائم المرئية'],
  'User.DiagNoMenus': ['没有可见菜单', 'No visible menus', 'لا توجد قوائم مرئية'],
  'User.DiagFunctions': ['功能权限', 'Function permissions', 'صلاحيات الوظائف'],
  'User.DiagRoles': ['角色与有效期', 'Roles and validity periods', 'الأدوار وفترات الصلاحية'],
  'User.DiagListAllowed': ['列表功能通过', 'List access allowed', 'عرض القائمة مسموح'],
  'User.DiagListDenied': ['列表功能拒绝', 'List access denied', 'عرض القائمة مرفوض'],
  'User.DiagDetails': [
    '查看范围明细（{count}）',
    'View scope details ({count})',
    'عرض تفاصيل النطاق ({count})'
  ],
  'User.DiagModules': ['暂无已接入的模块', 'No connected modules', 'لا توجد وحدات مرتبطة'],
  'User.DiagFailed': ['查询失败', 'Query failed', 'فشل الاستعلام'],
  'User.DiagApp': ['诊断应用', 'App to inspect', 'التطبيق المراد فحصه'],
  'User.DiagSelect': ['选择应用', 'Select app', 'اختر التطبيق'],
  'User.DiagActive': ['生效中', 'Active', 'ساري المفعول'],
  'User.DiagAccountOff': ['账号停用', 'Account disabled', 'الحساب معطّل'],
  'User.DiagRoleOff': ['角色停用', 'Role disabled', 'الدور معطّل'],
  'User.DiagAppAdmin': ['应用管理员', 'App administrator', 'مسؤول التطبيق'],
  'User.DiagUnbound': ['未绑定数据资源', 'No linked data resource', 'لا يوجد مورد بيانات مرتبط'],
  'User.DiagBadResource': ['资源无效', 'Invalid resource', 'المورد غير صالح'],
  'User.DiagNoScope': ['无匹配范围', 'No matching scope', 'لا يوجد نطاق مطابق'],
  'User.DiagCompany': ['指定公司范围', 'Selected companies', 'نطاق الشركات المحددة'],
  'User.DiagCreators': ['可见记录的创建人', 'Creators of visible records', 'منشئو السجلات المرئية'],
  'CrudRole.Title': ['功能角色', 'Function role', 'دور الوظائف'],
  'CrudRole.Manage': ['功能角色管理', 'Function roles', 'إدارة أدوار الوظائف'],
  'CrudRole.appsId': ['应用', 'Application', 'التطبيق'],
  'CrudRole.parentId': ['上级', 'Parent role', 'الدور الأعلى'],
  'CrudRole.roleCode': ['角色编码', 'Role code', 'رمز الدور'],
  'CrudRole.names': ['角色名称', 'Role name', 'اسم الدور'],
  'CrudRole.sortIndex': ['排序', 'Sort order', 'الترتيب'],
  'CrudRole.isActived': ['启用', 'Enabled', 'مفعّل'],
  'CrudRole.isSystem': ['系统角色', 'System role', 'دور النظام'],
  'CrudRole.remark': ['备注', 'Notes', 'ملاحظات'],
  'DataRole.Title': ['数据角色', 'Data role', 'دور البيانات'],
  'DataRole.Manage': ['数据角色管理', 'Data roles', 'إدارة أدوار البيانات'],
  'DataRole.appsId': ['应用', 'Application', 'التطبيق'],
  'DataRole.parentId': ['上级', 'Parent role', 'الدور الأعلى'],
  'DataRole.roleCode': ['角色编码', 'Role code', 'رمز الدور'],
  'DataRole.names': ['角色名称', 'Role name', 'اسم الدور'],
  'DataRole.sortIndex': ['排序', 'Sort order', 'الترتيب'],
  'DataRole.isActived': ['启用', 'Enabled', 'مفعّل'],
  'DataRole.isSystem': ['系统角色', 'System role', 'دور النظام'],
  'DataRole.remark': ['备注', 'Notes', 'ملاحظات']
} as const
