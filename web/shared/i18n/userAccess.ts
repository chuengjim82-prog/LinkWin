export const userAccess = {
  'User.Title': ['用户', 'User', 'مستخدم'],
  'User.Manage': ['用户管理', 'Manage users', 'إدارة المستخدمين'],
  'User.userName': ['用户名', 'Username', 'اسم المستخدم'],
  'User.nickName': ['昵称', 'Nickname', 'الاسم المستعار'],
  'User.password': ['密码', 'Password', 'كلمة المرور'],
  'User.avatar': ['头像', 'Avatar', 'الصورة الشخصية'],
  'User.phone': ['电话', 'Phone', 'الهاتف'],
  'User.email': ['邮箱', 'Email', 'البريد الإلكتروني'],
  'User.language': ['默认语言', 'Default language', 'اللغة الافتراضية'],
  'User.isAdmin': ['管理员', 'Administrator', 'مسؤول'],
  'User.isActived': ['启用', 'Enabled', 'مفعّل'],
  'User.remark': ['备注', 'Remarks', 'ملاحظات'],
  'User.employeeName': ['关联员工', 'Linked employee', 'الموظف المرتبط'],
  'User.companyName': ['法人公司', 'Legal entity', 'الكيان القانوني'],
  'User.departmentName': ['主部门', 'Primary department', 'القسم الرئيسي'],
  'User.grantedApps': ['有效应用', 'Active applications', 'التطبيقات المتاحة'],
  'User.NoEmployee': ['未关联员工', 'No linked employee', 'لا يوجد موظف مرتبط'],
  'User.NoApps': ['未授权应用', 'No application access', 'لا توجد صلاحيات للتطبيقات'],
  'User.Unlinked': ['未关联', 'Not linked', 'غير مرتبط'],
  'User.CheckEmployee': [
    '请检查员工是否已关联账号，或刷新重试。',
    'Check whether the employee already has an account, or refresh and try again.',
    'تحقق مما إذا كان الموظف مرتبطًا بحساب، أو حدّث الصفحة وحاول مرة أخرى.'
  ],
  'User.ReadOnly': [
    'admin 用户不可编辑或删除',
    'The admin account cannot be edited or deleted.',
    'لا يمكن تعديل حساب admin أو حذفه.'
  ],
  'User.KeepPassword': [
    '留空则不修改',
    'Leave blank to keep the current password',
    'اترك الحقل فارغًا للاحتفاظ بكلمة المرور الحالية'
  ],
  'User.System': ['跟随系统', 'System default', 'حسب النظام'],
  'User.DefaultLanguage': [
    '跟随系统默认语言',
    'Use the system default language',
    'استخدام لغة النظام الافتراضية'
  ],
  'User.InactiveLanguage': [
    '已停用（跟随系统）',
    'Disabled (using system default)',
    'معطّلة (تُستخدم لغة النظام)'
  ],
  'User.Grants': ['系统授权', 'Application access', 'صلاحيات التطبيقات'],
  'User.Selected': ['已选 {count} 项', 'Selected: {count}', 'عدد التطبيقات المحددة: {count}'],
  'User.LoadingApps': ['正在加载应用列表…', 'Loading applications…', 'جارٍ تحميل التطبيقات…'],
  'User.LoadFailed': ['应用列表加载失败', 'Could not load applications', 'تعذر تحميل التطبيقات'],
  'User.EmptyApps': [
    '暂无可授权的应用',
    'No applications available to grant',
    'لا توجد تطبيقات متاحة لمنح الصلاحيات'
  ],
  'AppsUser.Title': ['应用授权', 'Application access', 'صلاحيات التطبيقات'],
  'AppsUser.Manage': ['应用授权管理', 'Manage application access', 'إدارة صلاحيات التطبيقات'],
  'AppsUser.Application': ['管理应用', 'Application to manage', 'التطبيق المراد إدارته'],
  'AppsUser.Policy': [
    '超级管理员默认拥有全部应用，结束日期当天仍有效。',
    'Super administrators have access to all applications. Access includes the end date.',
    'للمسؤولين العامين صلاحية الوصول إلى جميع التطبيقات. تظل الصلاحية سارية حتى نهاية يوم الانتهاء.'
  ],
  'AppsUser.Search': ['登录账号或昵称', 'Username or nickname', 'اسم المستخدم أو الاسم المستعار'],
  'AppsUser.Login': ['登录账号', 'Username', 'اسم المستخدم'],
  'AppsUser.Nickname': ['昵称', 'Nickname', 'الاسم المستعار'],
  'AppsUser.Status': ['账号状态', 'Account status', 'حالة الحساب'],
  'AppsUser.Type': ['授权类型', 'Access level', 'نوع الصلاحية'],
  'AppsUser.Period': ['有效期', 'Validity period', 'فترة الصلاحية'],
  'AppsUser.None': ['未授权', 'No access', 'لا توجد صلاحية'],
  'AppsUser.Admin': ['应用管理员', 'Application administrator', 'مسؤول التطبيق'],
  'AppsUser.Standard': ['普通访问', 'Standard access', 'وصول عادي'],
  'AppsUser.Unlimited': ['不限', 'No limit', 'بلا حد'],
  'AppsUser.Range': ['{start} 至 {end}', '{start} to {end}', 'من {start} إلى {end}'],
  'AppsUser.Edit': ['编辑授权', 'Edit access', 'تعديل الصلاحية'],
  'AppsUser.Grant': ['授权', 'Grant access', 'منح الصلاحية'],
  'AppsUser.Allow': ['允许访问', 'Allow access', 'السماح بالوصول'],
  'AppsUser.Revoke': [
    '确认后将撤销此用户的应用访问权限。',
    'Confirming will revoke this user’s access to the application.',
    'سيؤدي التأكيد إلى إلغاء صلاحية هذا المستخدم في الوصول إلى التطبيق.'
  ],
  'AppsUser.LoadFailed': [
    '无法加载授权信息，请检查管理权限后重试',
    'Could not load access details. Check your administrator permissions and try again.',
    'تعذر تحميل الصلاحيات. تحقق من صلاحيات الإدارة وحاول مرة أخرى.'
  ],
  'AppsUser.InvalidDates': [
    '结束日期不能早于开始日期',
    'The end date cannot be earlier than the start date.',
    'لا يمكن أن يكون تاريخ الانتهاء قبل تاريخ البدء.'
  ],
  'AppsUser.Saved': ['授权已更新', 'Access updated', 'تم تحديث الصلاحيات'],
  'AppsUser.Enabled': ['启用', 'Enabled', 'مفعّل'],
  'AppsUser.Disabled': ['停用', 'Disabled', 'معطّل']
} as const
