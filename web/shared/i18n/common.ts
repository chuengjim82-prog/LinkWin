// 资源尚未加载时使用内置文案。键名与 Common.* 前端模块的 TextCode 一致。
export const common = {
  'Message.DraftAuth': [
    '单据服务认证失败，请联系管理员检查服务配置。订单草稿已保留。',
    'Document authentication failed. Ask an administrator to check the service settings. Your order draft was kept.',
    'فشلت مصادقة خدمة المستندات. اطلب من المسؤول مراجعة الإعدادات. تم الاحتفاظ بمسودة الطلب.'
  ],
  'Message.PageInvalid': [
    '分页数据格式不正确',
    'Invalid page data',
    'تنسيق بيانات الصفحة غير صالح'
  ],
  'Message.PageChanged': [
    '数据已变化，请重试',
    'Data changed. Try again.',
    'تغيّرت البيانات. أعد المحاولة.'
  ],
  'Message.PageIncomplete': [
    '分页数据不完整，请重试',
    'Incomplete page data. Try again.',
    'بيانات الصفحة غير مكتملة. أعد المحاولة.'
  ],
  'Form.DepartmentState': [
    '部门 #{id}（{state}）',
    'Department #{id} ({state})',
    'القسم رقم {id} ({state})'
  ],
  'Form.Safe': [
    '{name}必须是安全范围内的整数',
    '{name} must be a safe integer',
    'يجب أن تكون قيمة {name} عددًا صحيحًا ضمن النطاق الآمن'
  ],
  'Form.Range': [
    '{name}必须在 {min} 至 {max} 之间',
    '{name} must be between {min} and {max}',
    'يجب أن تكون قيمة {name} بين {min} و{max}'
  ],
  'Form.Role': ['角色', 'Role', 'الدور'],
  'Form.User': ['用户', 'User', 'المستخدم'],
  'Form.OwnerApp': ['所属应用', 'Application', 'التطبيق التابع له'],
  'Form.OwnerFeature': ['所属功能', 'Parent function', 'الوظيفة التابعة لها'],
  'Form.Sort': ['排序', 'Order', 'الترتيب'],
  'Form.Head': ['负责人', 'Manager', 'المسؤول'],
  'Form.StaffCount': ['员工数', 'Employee count', 'عدد الموظفين'],
  'Form.InvalidRegistration': [
    '注册日期无效',
    'Invalid registration date',
    'تاريخ التسجيل غير صالح'
  ],
  'Form.ExpiryRequired': ['请填写有效期至', 'Enter an expiry date', 'أدخل تاريخ انتهاء الصلاحية'],
  'Form.TopLevel': ['顶级{name}', 'Top-level {name}', '{name} في المستوى الأعلى'],
  'Form.FindUser': [
    '请选择用户，可搜索用户名、昵称或编号',
    'Search by username, nickname or ID',
    'ابحث باسم المستخدم أو الاسم المستعار أو الرقم'
  ],
  'Form.FindDepartment': [
    '请选择部门，可搜索名称',
    'Search departments by name',
    'ابحث عن قسم بالاسم'
  ],
  'Form.FindRelation': [
    '请选择{name}，可搜索名称或编号',
    'Select {name} by name or ID',
    'اختر {name} بالاسم أو الرقم'
  ],
  'Form.EntityMissing': [
    '{name}不存在或已删除',
    '{name} is missing or deleted',
    '{name} غير موجود أو محذوف'
  ],
  'Form.EntityFailed': ['{name}加载失败', 'Could not load {name}', 'تعذر تحميل {name}'],
  'Form.EntityNoMatch': [
    '未找到匹配的{name}',
    'No matches for {name}',
    'لا توجد نتائج مطابقة لـ {name}'
  ],
  'Form.EntityLoading': ['正在加载{name}…', 'Loading {name}…', 'جارٍ تحميل {name}…'],
  'Form.EntityMore': ['加载更多{name}', 'Load more · {name}', 'تحميل المزيد من {name}'],
  'Form.EntityAll': [
    '已加载全部 {total} 个{name}',
    '{name} · All {total} loaded',
    '{name} · تم تحميل الكل ({total})'
  ],
  'Form.NoResults': ['无匹配结果', 'No matches', 'لا توجد نتائج مطابقة'],
  'Form.NameKept': [
    '当前{name}名称加载失败，已保留原值。',
    'Could not load the current {name} name. The original value was kept.',
    'تعذر تحميل اسم {name} الحالي. تم الاحتفاظ بالقيمة الأصلية.'
  ],
  'Form.LinkKept': [
    '{name}加载失败，已保留原值。',
    'Could not load {name}. The original value was kept.',
    'تعذر تحميل {name}. تم الاحتفاظ بالقيمة الأصلية.'
  ],
  'Form.LinkMissing': [
    '{name}不存在或已删除，已保留原值；可清空或重新选择。',
    '{name} is missing or deleted. The original value was kept. Clear it or select another.',
    '{name} غير موجود أو محذوف. تم الاحتفاظ بالقيمة الأصلية. يمكنك مسحها أو اختيار قيمة أخرى.'
  ],
  'Form.UnnamedEntity': ['未命名{name}', 'Unnamed {name}', '{name} بلا اسم'],
  'Form.WithId': ['{name}（编号：{id}）', '{name} (ID: {id})', '{name} (الرقم: {id})'],
  'Form.LinkLoading': [
    '{name}正在加载（编号：{id}）',
    'Loading {name} (ID: {id})',
    'جارٍ تحميل {name} (الرقم: {id})'
  ],
  'Form.LinkFailed': [
    '{name}加载失败（编号：{id}）',
    'Could not load {name} (ID: {id})',
    'تعذر تحميل {name} (الرقم: {id})'
  ],
  'Form.LinkGone': [
    '{name}不存在（编号：{id}）',
    '{name} not found (ID: {id})',
    'لم يتم العثور على {name} (الرقم: {id})'
  ],
  'Message.Notice': ['提示', 'Notice', 'تنبيه'],
  'Message.RequestError': ['请求失败', 'Request failed', 'فشل الطلب'],
  'Message.NetworkError': ['网络错误', 'Network error', 'خطأ في الشبكة'],
  'Message.InvalidResponse': [
    '服务器返回的数据格式不正确，请重试或联系管理员',
    'Invalid server response. Try again or contact your administrator.',
    'استجابة الخادم غير صالحة. أعد المحاولة أو تواصل مع المسؤول.'
  ],
  'Message.GotIt': ['知道了', 'Got it', 'حسنًا'],
  'Message.Restoring': [
    '正在读取登录信息',
    'Loading sign-in details',
    'جارٍ تحميل معلومات تسجيل الدخول'
  ],
  'Message.RestoreFailed': [
    '恢复登录失败，请重新登录',
    'Could not restore your session. Sign in again.',
    'تعذر استعادة الجلسة. سجّل الدخول مجددًا.'
  ],
  'Message.IconUnknown': [
    '未识别图标：{name}',
    'Unknown icon: {name}',
    'أيقونة غير معروفة: {name}'
  ],
  'Message.IconFailed': ['图标加载失败', 'Could not load icon', 'تعذر تحميل الأيقونة'],
  'Message.IconError': [
    '图标加载失败：{name}',
    'Could not load icon: {name}',
    'تعذر تحميل الأيقونة: {name}'
  ],
  'Message.IconLoading': [
    '正在加载图标：{name}',
    'Loading icon: {name}',
    'جارٍ تحميل الأيقونة: {name}'
  ],
  'Message.ThemeSaveFailed': [
    '主题已切换，但浏览器未能保存，下次打开可能恢复默认。',
    'Theme changed, but the browser could not save it. The default may return next time.',
    'تم تغيير المظهر لكن المتصفح لم يحفظه. قد يعود المظهر الافتراضي في المرة المقبلة.'
  ],
  'Form.UserState': ['用户（{id}，{state}）', 'User ({id}, {state})', 'المستخدم ({id}، {state})'],
  'Form.Manage': ['{name}管理', 'Manage {name}', 'إدارة {name}'],
  'Form.Unnamed': ['未命名', 'Unnamed', 'بلا اسم'],
  'Message.TreeInvalid': [
    '树数据不完整或响应无效，请重新加载',
    'Tree data is incomplete or invalid. Reload the list.',
    'بيانات الشجرة غير مكتملة أو غير صالحة. أعد التحميل.'
  ],
  'Message.TreeDuplicate': [
    '记录编号无效或重复，请重新加载',
    'Invalid or duplicate record ID. Reload the list.',
    'رقم السجل غير صالح أو مكرر. أعد التحميل.'
  ],
  'Message.AuthUnavailable': [
    '认证服务暂时不可用',
    'Authentication service temporarily unavailable',
    'خدمة المصادقة غير متاحة مؤقتًا'
  ],
  'Message.SessionChanged': ['会话已变化', 'Session changed', 'تغيّرت الجلسة'],
  'Message.LoginInvalid': [
    '登录响应无效',
    'Invalid sign-in response',
    'استجابة تسجيل الدخول غير صالحة'
  ],
  'Message.AccountChanged': ['账号已切换', 'Account switched', 'تم تبديل الحساب'],
  'Message.LoginFirst': ['请先登录', 'Sign in first', 'سجّل الدخول أولًا'],
  'Message.AvatarResponse': [
    '头像文件响应无效',
    'Invalid profile picture response',
    'استجابة ملف الصورة الشخصية غير صالحة'
  ],
  'Message.AvatarRead': [
    '头像读取失败',
    'Could not load profile picture',
    'تعذر تحميل الصورة الشخصية'
  ],
  'Message.AvatarContentInvalid': [
    '无效的头像',
    'Invalid profile picture',
    'الصورة الشخصية غير صالحة'
  ],
  'Message.ResourcesResponse': [
    '语言资源响应无效',
    'Invalid translation resource response',
    'استجابة موارد الترجمة غير صالحة'
  ],
  'Message.TimeZoneResponse': [
    '时区响应无效',
    'Invalid time zone response',
    'استجابة المنطقة الزمنية غير صالحة'
  ],
  'Message.LanguageResponse': [
    '语言响应无效',
    'Invalid language response',
    'استجابة اللغة غير صالحة'
  ],
  'Message.AppResponse': [
    '应用响应无效',
    'Invalid application response',
    'استجابة التطبيق غير صالحة'
  ],
  'Message.NoBucket': [
    '没有可用的存储桶',
    'No storage bucket available',
    'لا توجد حاوية تخزين متاحة'
  ],
  'Message.FileExpired': ['登录已失效', 'Session expired', 'انتهت الجلسة'],
  'Message.FileOpen': ['无法打开文件', 'Unable to open file', 'تعذر فتح الملف'],
  'Message.FileUpload': ['上传失败', 'Upload failed', 'فشل الرفع'],
  'Menu.NotFound': ['未找到页面', 'Page not found', 'الصفحة غير موجودة'],
  'Menu.Available': [
    '可用功能 {count} 项',
    '{count} available tools',
    'عدد الأدوات المتاحة {count}'
  ],
  'Menu.Filter': ['筛选功能', 'Filter tools', 'تصفية الأدوات'],
  'Menu.Shortcuts': ['快捷入口', 'Shortcuts', 'اختصارات'],
  'Menu.Favorites': ['我的收藏', 'Favorites', 'المفضلة'],
  'Menu.Pin': ['收藏', 'Add to favorites', 'إضافة إلى المفضلة'],
  'Menu.Unpin': ['取消收藏', 'Remove from favorites', 'إزالة من المفضلة'],
  'Menu.Recent': ['最近访问', 'Recent', 'الأخيرة'],
  'Menu.All': ['全部菜单', 'All menus', 'كل القوائم'],
  'Menu.Retry': ['重新加载菜单', 'Reload menus', 'إعادة تحميل القوائم'],
  'Menu.Invalid': ['菜单数据格式不正确', 'Invalid menu data', 'بيانات القائمة غير صالحة'],
  'Menu.Failed': ['菜单加载失败', 'Could not load menus', 'تعذّر تحميل القوائم'],
  'Menu.Empty': [
    '当前账号暂无可用菜单',
    'No menus available for this account',
    'لا توجد قوائم متاحة لهذا الحساب'
  ],
  'Form.Fill': ['请填写{name}', 'Enter {name}', 'أدخل {name}'],
  'Form.KindSearch': ['搜索业务类型或编码', 'Business type or code', 'نوع النشاط أو رمزه'],
  'Form.StatusSearch': ['搜索状态名称或状态码', 'Status name or code', 'اسم الحالة أو رمزها'],
  'Form.AllResults': ['全部结果', 'All results', 'كل النتائج'],
  'Form.Account': ['账号或昵称', 'Account or nickname', 'الحساب أو الاسم المستعار'],
  'Message.ReloadCountry': ['重新加载国家', 'Reload countries', 'إعادة تحميل الدول'],
  'Button.TimeZone': ['时区', 'Time zone', 'المنطقة الزمنية'],
  'Button.ZoneLoading': ['正在加载时区…', 'Loading time zones…', 'جارٍ تحميل المناطق الزمنية…'],
  'Button.ZoneFailed': [
    '时区加载失败，请重试',
    'Could not load time zones. Try again.',
    'تعذّر تحميل المناطق الزمنية. أعد المحاولة.'
  ],
  'Button.ZoneSaveFailed': [
    '切换时区失败，请重试',
    'Could not change time zone. Try again.',
    'تعذّر تغيير المنطقة الزمنية. أعد المحاولة.'
  ],
  'Button.BrowserZone': ['跟随系统', 'Use device time zone', 'اتباع توقيت الجهاز'],
  'Button.Language': ['切换语言', 'Change language', 'تغيير اللغة'],
  'Button.Follow': ['跟随系统默认语言', 'Use system default', 'اتباع لغة النظام'],
  'Button.Failed': [
    '语言加载失败，请重试',
    'Could not load languages. Try again.',
    'تعذّر تحميل اللغات. أعد المحاولة.'
  ],
  'Button.SaveFailed': [
    '切换语言失败，请重试',
    'Could not change language. Try again.',
    'تعذّر تغيير اللغة. أعد المحاولة.'
  ],
  'Button.SwitchApp': ['切换系统', 'Switch app', 'تبديل التطبيق'],
  'Button.Account': ['账号菜单', 'Account menu', 'قائمة الحساب'],
  'Form.OldPassword': ['原密码', 'Current password', 'كلمة المرور الحالية'],
  'Form.NewPassword': ['新密码', 'New password', 'كلمة المرور الجديدة'],
  'Form.ConfirmPassword': ['确认新密码', 'Confirm new password', 'تأكيد كلمة المرور الجديدة'],
  'Form.PasswordLength': [
    '新密码需为 6 至 128 位',
    'Use 6 to 128 characters.',
    'استخدم من 6 إلى 128 حرفًا.'
  ],
  'Form.PasswordUnchanged': [
    '新密码不能与原密码相同',
    'Choose a different password.',
    'يجب أن تختلف كلمة المرور الجديدة عن الحالية.'
  ],
  'Form.PasswordMismatch': [
    '两次输入的新密码不一致',
    'The new passwords do not match.',
    'كلمتا المرور الجديدتان غير متطابقتين.'
  ],
  'Form.WrongPassword': [
    '原密码错误',
    'Incorrect current password.',
    'كلمة المرور الحالية غير صحيحة.'
  ],
  'Message.PasswordNotice': [
    '修改后需要重新登录，请先保存未完成的工作。',
    'Save your work first. You will need to sign in again.',
    'احفظ عملك أولًا. ستحتاج إلى تسجيل الدخول مجددًا.'
  ],
  'Message.PasswordChanged': [
    '密码已修改，请使用新密码重新登录',
    'Password changed. Sign in with your new password.',
    'تم تغيير كلمة المرور. سجّل الدخول بكلمة المرور الجديدة.'
  ],
  'Message.LogoutFailed': [
    '退出失败，请检查网络后重试',
    'Could not sign out. Check your connection and try again.',
    'تعذر تسجيل الخروج، تحقق من الاتصال وأعد المحاولة.'
  ],
  'Button.Logout': ['退出登录', 'Sign out', 'تسجيل الخروج'],
  'Button.Navigation': ['打开导航菜单', 'Open navigation', 'فتح قائمة التنقل'],
  'Button.Expand': ['展开菜单', 'Expand menu', 'توسيع القائمة'],
  'Button.Collapse': ['收起菜单', 'Collapse menu', 'طي القائمة'],
  'Button.SearchMenu': ['搜索菜单', 'Search menus', 'البحث في القوائم'],
  'Button.MenuDensity': ['菜单布局', 'Menu density', 'تباعد عناصر القائمة'],
  'Button.CompactMenu': ['紧凑布局', 'Compact', 'متقارب'],
  'Button.ComfortableMenu': ['宽松布局', 'Comfortable', 'متباعد'],
  'Form.MenuSearch': ['输入菜单名称或上级目录', 'Menu or parent name', 'اسم القائمة أو القسم'],
  'Message.NoMenuMatch': ['没有匹配的菜单', 'No matching menus', 'لا توجد قوائم مطابقة'],
  'Message.MenuDensityUnsaved': [
    '菜单布局已切换，浏览器未能保存此偏好。',
    'Menu density changed, but the browser could not save this preference.',
    'تم تغيير تباعد عناصر القائمة، لكن المتصفح لم يتمكن من حفظ هذا التفضيل.'
  ],
  'Button.Theme': ['切换主题', 'Change theme', 'تغيير المظهر'],
  'Button.system': ['跟随系统', 'System', 'النظام'],
  'Button.light': ['浅色主题', 'Light', 'فاتح'],
  'Button.dark': ['深色主题', 'Dark', 'داكن'],
  'Button.Save': ['保存', 'Save', 'حفظ'],
  'Button.Cancel': ['取消', 'Cancel', 'إلغاء'],
  'Button.Back': ['返回', 'Back', 'رجوع'],
  'Button.Create': ['新增', 'Add', 'إضافة'],
  'Button.Edit': ['编辑', 'Edit', 'تعديل'],
  'Button.Delete': ['删除', 'Delete', 'حذف'],
  'Button.ConfirmDelete': ['确认删除？', 'Delete this record?', 'هل تريد حذف هذا السجل؟'],
  'Button.Search': ['查询', 'Search', 'بحث'],
  'Button.Reset': ['重置', 'Reset', 'إعادة تعيين'],
  'Button.Keyword': ['关键字', 'Keyword', 'كلمة البحث'],
  'Button.KeywordPlaceholder': ['请输入关键字', 'Search', 'بحث'],
  'Button.Empty': ['暂无数据', 'No data', 'لا توجد بيانات'],
  'Button.Actions': ['操作', 'Actions', 'الإجراءات'],
  'Button.Loading': ['正在加载…', 'Loading…', 'جارٍ التحميل…'],
  'Button.NoApps': ['暂无其他可切换的系统', 'No other apps available', 'لا توجد تطبيقات أخرى'],
  'Button.Retry': ['加载失败，请重新展开', 'Reopen to retry', 'أعد الفتح للمحاولة مجددًا'],
  'Button.InvalidUrl': ['（网址未配置或无效）', ' (invalid URL)', ' (رابط غير صالح)'],
  'Button.Reload': ['重新加载', 'Reload', 'إعادة التحميل'],
  'Button.TryAgain': ['重试', 'Retry', 'إعادة المحاولة'],
  'Button.Confirm': ['确定', 'OK', 'موافق'],
  'Button.ConfirmAction': ['确认', 'Confirm', 'تأكيد'],
  'Button.Close': ['关闭', 'Close', 'إغلاق'],
  'Button.Submit': ['提交', 'Submit', 'إرسال'],
  'Button.Refresh': ['刷新', 'Refresh', 'تحديث'],
  'Button.Clear': ['清空', 'Clear', 'مسح'],
  'Button.ExpandAll': ['全部展开', 'Expand all', 'توسيع الكل'],
  'Button.CollapseAll': ['全部收起', 'Collapse all', 'طي الكل'],
  'Button.AddRoot': ['新增顶级', 'Add root', 'إضافة عنصر رئيسي'],
  'Button.AddChild': ['新增子级', 'Add child', 'إضافة عنصر فرعي'],
  'Button.ExpandChildren': ['展开子级', 'Expand children', 'توسيع العناصر الفرعية'],
  'Button.CollapseChildren': ['收起子级', 'Collapse children', 'طي العناصر الفرعية'],
  'Button.ClearSearch': ['清空搜索查看', 'Clear search to view', 'مسح البحث لعرض السجل'],
  'Button.Advanced': ['高级查询', 'Advanced search', 'بحث متقدم'],
  'Button.More': ['更多', 'More', 'المزيد'],
  'Button.Details': ['详情', 'Details', 'التفاصيل'],
  'Button.Upload': ['上传', 'Upload', 'رفع'],
  'Button.Download': ['下载', 'Download', 'تنزيل'],
  'Button.Preview': ['预览', 'Preview', 'معاينة'],
  'Button.EnableCellCopy': [
    '开启单元格快捷复制',
    'Enable quick cell copy',
    'تفعيل النسخ السريع للخلايا'
  ],
  'Button.DisableCellCopy': [
    '关闭单元格快捷复制',
    'Disable quick cell copy',
    'إيقاف النسخ السريع للخلايا'
  ],
  'Button.Copy': ['复制', 'Copy', 'نسخ'],
  'Button.Export': ['导出', 'Export', 'تصدير'],
  'Button.Disable': ['停用', 'Disable', 'تعطيل'],
  'Button.Enable': ['启用', 'Enable', 'تفعيل'],
  'Form.ContinueAdding': ['保存后继续新增', 'Add another after saving', 'إضافة سجل آخر بعد الحفظ'],
  'Form.AllApps': ['全部应用', 'All applications', 'كل التطبيقات'],
  'Form.App': ['应用', 'Application', 'التطبيق'],
  'Form.FilterApp': ['筛选所属应用', 'Filter by application', 'تصفية حسب التطبيق'],
  'Form.AllTypes': ['全部类型', 'All types', 'كل الأنواع'],
  'Form.AllBuckets': ['全部存储桶', 'All buckets', 'كل حاويات التخزين'],
  'Form.All': ['全部', 'All', 'الكل'],
  'Form.Yes': ['是', 'Yes', 'نعم'],
  'Form.No': ['否', 'No', 'لا'],
  'Form.Enabled': ['已启用', 'Enabled', 'مفعّل'],
  'Form.Disabled': ['已停用', 'Disabled', 'معطّل'],
  'Form.KeywordAll': ['综合关键字', 'Search all fields', 'بحث في جميع الحقول'],
  'Form.SearchShort': ['搜索', 'Search', 'بحث'],
  'Form.SearchNamed': ['搜索{name}', 'Search {name}', 'البحث في {name}'],
  'Form.KeywordNamed': ['{name}关键字', '{name} keyword', 'كلمة البحث في {name}'],
  'Form.ActionNamed': ['{action}{name}', '{action} {name}', '{action} {name}'],
  'Form.ParameterSearch': [
    '参数编码、名称、值或类型',
    'Parameter code, name, value or type',
    'رمز المعلمة أو اسمها أو قيمتها أو نوعها'
  ],
  'Form.LanguageSearch': ['语言名称或编码', 'Language name or code', 'اسم اللغة أو رمزها'],
  'Form.ModuleSearch': ['搜索模块名称或编码', 'Module name or code', 'اسم الوحدة أو رمزها'],
  'Form.Module': ['模块', 'Module', 'الوحدة'],
  'Form.TextSearch': [
    '编码、名称、原文或译文',
    'Code, name, source or translation',
    'الرمز أو الاسم أو النص الأصلي أو الترجمة'
  ],
  'Form.OptionKind': ['选项类别', 'Option categories', 'فئات الخيارات'],
  'Form.OptionItem': ['选项项目', 'Options', 'الخيارات'],
  'Form.Serv6Status': ['业务状态定义', 'Business status definition', 'تعريف حالة العمل'],
  'Form.Status': ['状态', 'Status', 'الحالة'],
  'Form.DateRange': ['日期范围', 'Date range', 'نطاق التاريخ'],
  'Form.StartDate': ['开始日期', 'Start date', 'تاريخ البدء'],
  'Form.EndDate': ['结束日期', 'End date', 'تاريخ الانتهاء'],
  'Form.Select': ['请选择', 'Select', 'اختر'],
  'Form.Settings': ['更多设置', 'More settings', 'إعدادات إضافية'],
  'Form.ContactSettings': [
    '更多设置（联系信息）',
    'More settings (contact information)',
    'إعدادات إضافية (معلومات الاتصال)'
  ],
  'Form.Expand': ['展开', 'Expand', 'توسيع'],
  'Form.Collapse': ['收起', 'Collapse', 'طي'],
  'Form.Enter': ['请输入{name}', 'Enter {name}', 'أدخل {name}'],
  'Form.SelectNamed': ['请选择{name}', 'Select {name}', 'اختر {name}'],
  'Table.Pull': ['下拉刷新', 'Pull to refresh', 'اسحب للأسفل للتحديث'],
  'Table.Release': ['松开刷新', 'Release to refresh', 'اترك للتحديث'],
  'Table.More': ['加载更多', 'Load more', 'تحميل المزيد'],
  'Table.Loaded': [
    '已加载 {count} / {total} 条',
    'Loaded {count} of {total}',
    'تم تحميل {count} من {total}'
  ],
  'Table.End': ['没有更多了', 'No more results', 'لا توجد نتائج أخرى'],
  'Table.Total': ['共 {count} 条', '{count} total', 'المجموع {count}'],
  'Table.Range': [
    '第 {start}–{end} 条 / 总共 {count} 条',
    '{start}–{end} of {count}',
    '{start}–{end} من {count}'
  ],
  'Table.Records': ['总共 {count} 条', '{count} records', 'عدد السجلات {count}'],
  'Table.Items': ['共 {count} 项', '{count} items', 'عدد العناصر {count}'],
  'Table.Matches': [
    '匹配 {matches} 项 / 共 {count} 项',
    '{matches} matches out of {count}',
    '{matches} من أصل {count}'
  ],
  'Table.Icons': ['共 {count} 个图标', '{count} icons', 'عدد الأيقونات {count}'],
  'Table.Orders': ['共 {count} 单', '{count} orders', 'عدد الطلبات {count}'],
  'Table.Containers': ['共 {count} 柜', '{count} containers', 'عدد الحاويات {count}'],
  'Button.DiscardEdit': ['放弃', 'Discard', 'تجاهل'],
  'Table.MoveCell': ['切换单元格', 'Move between cells', 'التنقل بين الخلايا'],
  'Table.CancelEdit': ['取消编辑', 'Cancel edit', 'إلغاء التحرير'],
  'Table.InlineEdit': ['点击单元格编辑', 'Click a cell to edit', 'انقر على خلية للتحرير'],
  'Button.ShowSection': ['展开', 'Expand', 'توسيع'],
  'Button.FoldSection': ['收起', 'Collapse', 'طي'],
  'Fee.Name': ['费用', 'Fee', 'الرسوم'],
  'Fee.Create': ['新增收支项目', 'Add income and expense item', 'إضافة بند إيرادات ومصروفات'],
  'Fee.Link': ['关联并选中', 'Link and select', 'ربط وتحديد'],
  'Fee.LinkScope': [
    '已新增 {fees}。关联到 {service}（通用，适用所有业务子类）？',
    'Added {fees}. Link to {service} for all business subtypes?',
    'تمت إضافة {fees}. هل تريد الربط بـ {service} لجميع أنواع الأعمال الفرعية؟'
  ],
  'Fee.Inactive': [
    '费用已停用，无法关联',
    'Inactive fees cannot be linked',
    'لا يمكن ربط الرسوم غير النشطة'
  ],
  'Fee.Empty': [
    '当前范围没有可添加的收支项目',
    'No income and expense items available in this scope',
    'لا تتوفر بنود إيرادات ومصروفات ضمن هذا النطاق'
  ],
  'Fee.AllResults': ['全选当前结果', 'Select results', 'تحديد كل النتائج'],
  'Fee.Selected': ['已选 {count} 项', '{count} selected', 'تم تحديد {count}'],
  'Fee.ServiceName': ['基础服务：{name}', 'Base service · {name}', 'الخدمة الأساسية · {name}'],
  'Fee.Service': ['基础服务', 'Base service', 'الخدمة الأساسية'],
  'Fee.None': ['未指定', 'Unspecified', 'غير محدد'],
  'Fee.Filter': [
    '筛选收支项目',
    'Filter income and expense items',
    'تصفية بنود الإيرادات والمصروفات'
  ],
  'Fee.Query': [
    '搜索项目名称、编号或单位',
    'Search by name, ID or unit',
    'ابحث بالاسم أو الرقم أو الوحدة'
  ],
  'Fee.Choices': [
    '可选收支项目',
    'Available income and expense items',
    'بنود الإيرادات والمصروفات المتاحة'
  ],
  'Fee.Sales': ['销售', 'Sales', 'مبيعات'],
  'Fee.Purchase': ['采购', 'Purchasing', 'مشتريات'],
  'Fee.NoMatch': [
    '没有匹配的收支项目',
    'No matching income and expense items',
    'لا توجد بنود إيرادات ومصروفات مطابقة'
  ],
  'Table.Columns': ['列设置', 'Columns', 'الأعمدة'],
  'Table.Restore': ['恢复默认', 'Reset columns', 'استعادة الافتراضي'],
  'Table.Move': [
    '拖动或用上下键移动列',
    'Drag or use arrow keys to move column',
    'اسحب أو استخدم الأسهم لتحريك العمود'
  ],
  'Table.Resize': [
    '拖动调整列宽，双击还原',
    'Drag to resize, double-click to reset',
    'اسحب لتغيير العرض أو انقر مرتين لاستعادته'
  ],
  'Table.Visible': ['显示列', 'Visible columns', 'الأعمدة الظاهرة'],
  'Table.ShowAll': ['显示全部', 'Show all', 'عرض الكل'],
  'Table.Scroll': ['表格横向滚动', 'Scroll table horizontally', 'تمرير الجدول أفقيًا'],
  'Table.TreeIssue': ['层级异常', 'Invalid hierarchy', 'تسلسل هرمي غير صالح'],
  'Message.Saved': ['保存成功', 'Saved successfully', 'تم الحفظ بنجاح'],
  'Message.Deleted': ['删除成功', 'Deleted successfully', 'تم الحذف بنجاح'],
  'Message.Updated': ['更新成功', 'Updated successfully', 'تم التحديث بنجاح'],
  'Message.Added': ['添加成功', 'Added successfully', 'تمت الإضافة بنجاح'],
  'Message.Submitted': ['提交成功', 'Submitted successfully', 'تم الإرسال بنجاح'],
  'Message.Created': ['已创建', 'Created', 'تم الإنشاء'],
  'Message.SavedShort': ['已保存', 'Saved', 'تم الحفظ'],
  'Message.DeletedShort': ['已删除', 'Deleted', 'تم الحذف'],
  'Message.SaveFailed': ['保存失败', 'Could not save', 'تعذر الحفظ'],
  'Message.DeleteFailed': ['删除失败', 'Could not delete', 'تعذر الحذف'],
  'Message.DeleteRetry': [
    '删除失败，请重试',
    'Could not delete. Try again.',
    'تعذر الحذف. أعد المحاولة.'
  ],
  'Message.SaveRetry': [
    '保存失败，请重试',
    'Could not save. Try again.',
    'تعذر الحفظ. أعد المحاولة.'
  ],
  'Message.LoadFailed': ['加载失败', 'Could not load', 'تعذر التحميل'],
  'Message.DocsAuthFailed': [
    '文档服务认证失败，请稍后重试。其他功能仍可使用。',
    'Document service authentication failed. Try again later. Other features are still available.',
    'تعذر التحقق من الهوية في خدمة المستندات. حاول لاحقًا. لا تزال الميزات الأخرى متاحة.'
  ],
  'Message.PageFailed': ['页面加载失败', 'Page could not load', 'تعذر تحميل الصفحة'],
  'Message.PageRecovery': [
    '请检查网络连接，然后重新加载页面。',
    'Check your connection and reload the page.',
    'تحقق من اتصال الشبكة ثم أعد تحميل الصفحة.'
  ],
  'Message.AppsFailed': ['应用列表加载失败', 'Could not load applications', 'تعذر تحميل التطبيقات'],
  'Message.BucketsFailed': [
    '存储桶列表加载失败',
    'Could not load buckets',
    'تعذر تحميل حاويات التخزين'
  ],
  'Message.DiscardChanges': [
    '放弃未保存的修改？',
    'Discard unsaved changes?',
    'هل تريد تجاهل التغييرات غير المحفوظة؟'
  ],
  'Message.LoadRetry': [
    '数据加载失败，请重试',
    'Could not load data. Try again.',
    'تعذر تحميل البيانات. أعد المحاولة.'
  ],
  'Message.Loading': ['正在加载中', 'Loading…', 'جارٍ التحميل…'],
  'Message.LoadingShort': ['正在加载', 'Loading…', 'جارٍ التحميل…'],
  'Message.LoadingHint': ['加载中…', 'Loading…', 'جارٍ التحميل…'],
  'Message.DeleteNamed': [
    '确认删除{type}「{name}」？',
    'Delete {type} “{name}”?',
    'هل تريد حذف {type} «{name}»؟'
  ],
  'Message.NotVisible': [
    '已保存记录不在当前搜索结果中',
    'The saved record is outside the current results.',
    'السجل المحفوظ ليس ضمن نتائج البحث الحالية.'
  ],
  'Message.RemoveChildren': [
    '存在子节点，请先移动或删除子节点',
    'Move or delete child items first.',
    'انقل العناصر الفرعية أو احذفها أولًا.'
  ],
  'Message.FixTree': ['请先修复层级异常', 'Fix the hierarchy first.', 'صحح التسلسل الهرمي أولًا.'],
  'Button.ChangeAvatar': ['更换头像', 'Change profile photo', 'تغيير الصورة الشخصية'],
  'Message.AvatarInvalid': [
    '请选择不超过 2 MB 的 JPG、PNG 或 WebP 图片',
    'Choose a JPG, PNG or WebP image up to 2 MB',
    'اختر صورة JPG أو PNG أو WebP بحجم لا يتجاوز 2 ميغابايت'
  ],
  'Message.AvatarFailed': [
    '头像更新失败，请重试',
    'Could not update your profile photo. Try again.',
    'تعذر تحديث الصورة الشخصية. حاول مرة أخرى.'
  ],
  'Message.AvatarSaved': ['头像已更新', 'Profile photo updated', 'تم تحديث الصورة الشخصية'],
  'Message.Uploaded': ['文件上传成功', 'File uploaded', 'تم رفع الملف'],
  'Message.UploadFailed': ['上传失败', 'Upload failed', 'تعذر الرفع'],
  'Message.FileDeleted': ['文件已删除', 'File deleted', 'تم حذف الملف'],
  'Message.FileUpdated': ['文件已更新', 'File updated', 'تم تحديث الملف'],
  'Message.CopyManual': [
    '请按 Ctrl+C 或 ⌘C 复制所选文字',
    'Press Ctrl+C or ⌘C to copy the selection',
    'اضغط Ctrl+C أو ⌘C لنسخ النص المحدد'
  ],
  'Message.Copied': ['已复制', 'Copied', 'تم النسخ'],
  'Message.OperationFailed': ['操作失败', 'Operation failed', 'فشلت العملية']
} as const

export type CommonKey = keyof typeof common
export type Parameters = Record<string, string | number>

// 单次替换参数，名称中的花括号和美元符号均按普通文本显示。
export function formatText(template: string, values?: Parameters) {
  if (!values) return template
  return template.replace(/\{(\w+)\}/g, (match: string, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : match
  )
}
