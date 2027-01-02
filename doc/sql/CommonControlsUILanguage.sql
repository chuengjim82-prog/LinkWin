-- 在 LinkWinBase 执行。只补充前端语言资源，保留现有译文和模块配置。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',
        @LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51001,'Language configuration busy',1;
    DECLARE @creator int,@nick varchar(50),@now datetime=SYSUTCDATETIME(),
        @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0 AND IsActived=1),
        @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0 AND IsActived=1);
    SELECT TOP 1 @creator=Id,@nick=NickName FROM dbo.tb_Auth_User WHERE IsAdmin=1 AND IsDeleted=0 ORDER BY Id;
    IF @nick IS NULL OR @en IS NULL OR @ar IS NULL
        THROW 51002,'Missing administrator or languages',1;

    DECLARE @areas TABLE(AreaCode varchar(50) PRIMARY KEY,Title nvarchar(50),AreaId int);
    INSERT @areas(AreaCode,Title) VALUES ('Common.Form',N'公共表单'),('Common.Message',N'公共消息'),('Page.CrudInfo',N'功能管理页面');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,1,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public frontend areas',1;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Common.Message','DraftAuth',N'单据服务认证失败，请联系管理员检查服务配置。订单草稿已保留。',N'Document authentication failed. Ask an administrator to check the service settings. Your order draft was kept.',N'فشلت مصادقة خدمة المستندات. اطلب من المسؤول مراجعة الإعدادات. تم الاحتفاظ بمسودة الطلب.'),
    ('Common.Message','PageInvalid',N'分页数据格式不正确',N'Invalid page data',N'تنسيق بيانات الصفحة غير صالح'),
    ('Common.Message','PageChanged',N'数据已变化，请重试',N'Data changed. Try again.',N'تغيّرت البيانات. أعد المحاولة.'),
    ('Common.Message','PageIncomplete',N'分页数据不完整，请重试',N'Incomplete page data. Try again.',N'بيانات الصفحة غير مكتملة. أعد المحاولة.'),
    ('Common.Form','DepartmentState',N'部门 #{id}（{state}）',N'Department #{id} ({state})',N'القسم رقم {id} ({state})'),
    ('Common.Form','Safe',N'{name}必须是安全范围内的整数',N'{name} must be a safe integer',N'يجب أن تكون قيمة {name} عددًا صحيحًا ضمن النطاق الآمن'),
    ('Common.Form','Range',N'{name}必须在 {min} 至 {max} 之间',N'{name} must be between {min} and {max}',N'يجب أن تكون قيمة {name} بين {min} و{max}'),
    ('Common.Form','Role',N'角色',N'Role',N'الدور'),
    ('Common.Form','User',N'用户',N'User',N'المستخدم'),
    ('Common.Form','OwnerApp',N'所属应用',N'Application',N'التطبيق التابع له'),
    ('Common.Form','OwnerFeature',N'所属功能',N'Parent function',N'الوظيفة التابعة لها'),
    ('Common.Form','Sort',N'排序',N'Order',N'الترتيب'),
    ('Common.Form','Head',N'负责人',N'Manager',N'المسؤول'),
    ('Common.Form','StaffCount',N'员工数',N'Employee count',N'عدد الموظفين'),
    ('Common.Form','InvalidRegistration',N'注册日期无效',N'Invalid registration date',N'تاريخ التسجيل غير صالح'),
    ('Common.Form','ExpiryRequired',N'请填写有效期至',N'Enter an expiry date',N'أدخل تاريخ انتهاء الصلاحية'),
    ('Common.Form','TopLevel',N'顶级{name}',N'Top-level {name}',N'{name} في المستوى الأعلى'),
    ('Common.Form','FindUser',N'请选择用户，可搜索用户名、昵称或编号',N'Search by username, nickname or ID',N'ابحث باسم المستخدم أو الاسم المستعار أو الرقم'),
    ('Common.Form','FindDepartment',N'请选择部门，可搜索名称',N'Search departments by name',N'ابحث عن قسم بالاسم'),
    ('Common.Form','FindRelation',N'请选择{name}，可搜索名称或编号',N'Select {name} by name or ID',N'اختر {name} بالاسم أو الرقم'),
    ('Common.Form','EntityMissing',N'{name}不存在或已删除',N'{name} is missing or deleted',N'{name} غير موجود أو محذوف'),
    ('Common.Form','EntityFailed',N'{name}加载失败',N'Could not load {name}',N'تعذر تحميل {name}'),
    ('Common.Form','EntityNoMatch',N'未找到匹配的{name}',N'No matches for {name}',N'لا توجد نتائج مطابقة لـ {name}'),
    ('Common.Form','EntityLoading',N'正在加载{name}…',N'Loading {name}…',N'جارٍ تحميل {name}…'),
    ('Common.Form','EntityMore',N'加载更多{name}',N'Load more · {name}',N'تحميل المزيد من {name}'),
    ('Common.Form','EntityAll',N'已加载全部 {total} 个{name}',N'{name} · All {total} loaded',N'{name} · تم تحميل الكل ({total})'),
    ('Common.Form','NoResults',N'无匹配结果',N'No matches',N'لا توجد نتائج مطابقة'),
    ('Common.Form','NameKept',N'当前{name}名称加载失败，已保留原值。',N'Could not load the current {name} name. The original value was kept.',N'تعذر تحميل اسم {name} الحالي. تم الاحتفاظ بالقيمة الأصلية.'),
    ('Common.Form','LinkKept',N'{name}加载失败，已保留原值。',N'Could not load {name}. The original value was kept.',N'تعذر تحميل {name}. تم الاحتفاظ بالقيمة الأصلية.'),
    ('Common.Form','LinkMissing',N'{name}不存在或已删除，已保留原值；可清空或重新选择。',N'{name} is missing or deleted. The original value was kept. Clear it or select another.',N'{name} غير موجود أو محذوف. تم الاحتفاظ بالقيمة الأصلية. يمكنك مسحها أو اختيار قيمة أخرى.'),
    ('Common.Form','UnnamedEntity',N'未命名{name}',N'Unnamed {name}',N'{name} بلا اسم'),
    ('Common.Form','WithId',N'{name}（编号：{id}）',N'{name} (ID: {id})',N'{name} (الرقم: {id})'),
    ('Common.Form','LinkLoading',N'{name}正在加载（编号：{id}）',N'Loading {name} (ID: {id})',N'جارٍ تحميل {name} (الرقم: {id})'),
    ('Common.Form','LinkFailed',N'{name}加载失败（编号：{id}）',N'Could not load {name} (ID: {id})',N'تعذر تحميل {name} (الرقم: {id})'),
    ('Common.Form','LinkGone',N'{name}不存在（编号：{id}）',N'{name} not found (ID: {id})',N'لم يتم العثور على {name} (الرقم: {id})'),
    ('Common.Message','Notice',N'提示',N'Notice',N'تنبيه'),
    ('Common.Message','RequestError',N'请求失败',N'Request failed',N'فشل الطلب'),
    ('Common.Message','NetworkError',N'网络错误',N'Network error',N'خطأ في الشبكة'),
    ('Common.Message','InvalidResponse',N'服务器返回的数据格式不正确，请重试或联系管理员',N'Invalid server response. Try again or contact your administrator.',N'استجابة الخادم غير صالحة. أعد المحاولة أو تواصل مع المسؤول.'),
    ('Common.Message','GotIt',N'知道了',N'Got it',N'حسنًا'),
    ('Common.Message','Restoring',N'正在读取登录信息',N'Loading sign-in details',N'جارٍ تحميل معلومات تسجيل الدخول'),
    ('Common.Message','RestoreFailed',N'恢复登录失败，请重新登录',N'Could not restore your session. Sign in again.',N'تعذر استعادة الجلسة. سجّل الدخول مجددًا.'),
    ('Common.Message','IconUnknown',N'未识别图标：{name}',N'Unknown icon: {name}',N'أيقونة غير معروفة: {name}'),
    ('Common.Message','IconFailed',N'图标加载失败',N'Could not load icon',N'تعذر تحميل الأيقونة'),
    ('Common.Message','IconError',N'图标加载失败：{name}',N'Could not load icon: {name}',N'تعذر تحميل الأيقونة: {name}'),
    ('Common.Message','IconLoading',N'正在加载图标：{name}',N'Loading icon: {name}',N'جارٍ تحميل الأيقونة: {name}'),
    ('Common.Message','ThemeSaveFailed',N'主题已切换，但浏览器未能保存，下次打开可能恢复默认。',N'Theme changed, but the browser could not save it. The default may return next time.',N'تم تغيير المظهر لكن المتصفح لم يحفظه. قد يعود المظهر الافتراضي في المرة المقبلة.'),
    ('Page.CrudInfo','Check',N'权限检查',N'Permission check',N'فحص الصلاحيات'),
    ('Page.CrudInfo','CheckAgain',N'重新检查',N'Check again',N'إعادة الفحص'),
    ('Page.CrudInfo','Checking',N'正在核对权限配置',N'Checking permissions',N'جارٍ فحص إعدادات الصلاحيات'),
    ('Page.CrudInfo','CheckFailed',N'检查失败，请确认服务已更新且具备功能列表查询权限。',N'Check failed. Verify the service version and permission to view the function list.',N'فشل الفحص. تحقق من تحديث الخدمة وصلاحية عرض قائمة الوظائف.'),
    ('Page.CrudInfo','CheckFilter',N'筛选应用',N'Filter apps',N'تصفية التطبيقات'),
    ('Page.CrudInfo','CheckType',N'检查类型',N'Check type',N'نوع الفحص'),
    ('Page.CrudInfo','CheckTypes',N'全部类型',N'All types',N'كل الأنواع'),
    ('Page.CrudInfo','CheckSearch',N'搜索路径、功能、角色或菜单编码',N'Search paths, functions, roles or menu codes',N'ابحث عن مسار أو وظيفة أو دور أو رمز قائمة'),
    ('Page.CrudInfo','CheckNote',N'仅检查配置，不修改授权。公开菜单和登录后的选项查询免绑定，报价和海运订单接口暂不检查。未映射不代表允许访问。',N'This check does not change permissions. Public menus and option queries after sign-in need no binding. Quote and sea order APIs are excluded. Missing mappings do not imply access.',N'يفحص الإعدادات دون تغيير الصلاحيات. لا تحتاج القوائم العامة واستعلامات الخيارات بعد الدخول إلى ربط. لا يشمل الفحص واجهات عروض الأسعار وطلبات الشحن البحري. غياب الربط لا يعني السماح بالوصول.'),
    ('Page.CrudInfo','CheckIncomplete',N'接口检查未完成',N'API check incomplete',N'لم يكتمل فحص الواجهات'),
    ('Page.CrudInfo','CheckEmpty',N'没有匹配的检查项',N'No matching checks',N'لا توجد فحوص مطابقة'),
    ('Page.CrudInfo','CheckClean',N'当前检查范围内未发现问题',N'No issues found in this scope',N'لم يتم العثور على مشاكل في هذا النطاق'),
    ('Page.CrudInfo','CheckBase',N'管理后台',N'Administration',N'لوحة الإدارة'),
    ('Page.CrudInfo','CheckBzss',N'业务系统',N'Business System',N'نظام الأعمال'),
    ('Page.CrudInfo','CheckFinance',N'财务系统',N'Finance System',N'النظام المالي'),
    ('Page.CrudInfo','CheckUnknown',N'所属应用未知',N'Unknown application',N'تطبيق غير معروف'),
    ('Page.CrudInfo','Check_unavailable',N'清单未接入',N'API inventory unavailable',N'قائمة الواجهات غير متاحة'),
    ('Page.CrudInfo','Help_unavailable',N'未完成接口比对。请检查对应服务和接口清单配置。',N'Comparison incomplete. Check the service and its API inventory settings.',N'لم تكتمل المقارنة. تحقق من الخدمة وإعدادات قائمة الواجهات.'),
    ('Page.CrudInfo','Check_duplicate',N'重复映射',N'Duplicate mapping',N'ربط مكرر'),
    ('Page.CrudInfo','Help_duplicate',N'核对同一应用内的关联功能。当前需同时拥有这些权限。',N'Review the linked functions in this app. All these permissions are currently required.',N'راجع الوظائف المرتبطة في التطبيق. جميع هذه الصلاحيات مطلوبة حاليًا.'),
    ('Page.CrudInfo','Check_orphan',N'接口缺少所属功能',N'API has no parent function',N'واجهة بلا وظيفة'),
    ('Page.CrudInfo','Help_orphan',N'核对接口记录和所属应用，重新关联有效功能。',N'Check the endpoint and its app, then link it to a valid function.',N'تحقق من الواجهة وتطبيقها ثم اربطها بوظيفة صالحة.'),
    ('Page.CrudInfo','Check_stale',N'接口未找到',N'Endpoint not found',N'تعذر العثور على الواجهة'),
    ('Page.CrudInfo','Help_stale',N'核对服务版本、请求方法和路径，确认是否需要更新映射。',N'Check the service version, HTTP method and path before updating the mapping.',N'تحقق من إصدار الخدمة وطريقة الطلب والمسار قبل تحديث الربط.'),
    ('Page.CrudInfo','Check_missing',N'接口未映射',N'Unmapped endpoint',N'واجهة غير مرتبطة'),
    ('Page.CrudInfo','Help_missing',N'确认是否需要功能授权。公共接口或独立策略保护的接口可单独评估。',N'Check whether a function permission is required. Assess public endpoints and those protected by separate policies individually.',N'تحقق من الحاجة إلى صلاحية وظيفة. راجع الواجهات العامة والمحميّة بسياسات مستقلة كلًا على حدة.'),
    ('Page.CrudInfo','Check_brokenMenu',N'菜单绑定失效',N'Invalid menu binding',N'ربط القائمة غير صالح'),
    ('Page.CrudInfo','Help_brokenMenu',N'在菜单管理中重新选择本应用的有效功能。',N'Select a valid function in this app in Menu management.',N'اختر وظيفة صالحة لهذا التطبيق في إدارة القوائم.'),
    ('Page.CrudInfo','Check_menu',N'菜单未绑定',N'Unbound menu',N'قائمة غير مرتبطة'),
    ('Page.CrudInfo','Help_menu',N'在菜单管理中绑定页面查询功能，或确认是否为公开菜单。',N'Link the page query function in Menu management or verify the menu is public.',N'اربط وظيفة الاستعلام عن الصفحة في إدارة القوائم أو تحقق من أن القائمة عامة.'),
    ('Page.CrudInfo','Check_brokenData',N'数据资源失效',N'Invalid data resource',N'مورد بيانات غير صالح'),
    ('Page.CrudInfo','Help_brokenData',N'在功能列表中重新选择同一应用的有效数据资源。',N'Select a valid resource from the same app in the function list.',N'اختر موردًا صالحًا من التطبيق نفسه في قائمة الوظائف.'),
    ('Page.CrudInfo','Check_scope',N'数据范围未启用',N'Data scope disabled',N'نطاق البيانات غير مفعّل'),
    ('Page.CrudInfo','Help_scope',N'当前未配置数据范围限制。如需隔离，先配置数据角色和规则，再绑定资源。',N'No data scope restrictions are configured. To restrict access, set up data roles and rules before linking resources.',N'لا توجد قيود لنطاق البيانات. لتقييد الوصول أعدّ أدوار البيانات وقواعدها قبل ربط الموارد.'),
    ('Page.CrudInfo','Check_brokenRole',N'角色关联失效',N'Invalid role binding',N'ربط الدور غير صالح'),
    ('Page.CrudInfo','Help_brokenRole',N'核对角色功能关联中的失效功能或跨应用绑定。',N'Check role assignments for invalid functions and cross-app links.',N'تحقق من وجود وظائف غير صالحة أو روابط بين التطبيقات في تعيينات الدور.'),
    ('Page.CrudInfo','Check_emptyRole',N'角色没有有效功能',N'Role has no active functions',N'دور بلا وظائف فعالة'),
    ('Page.CrudInfo','Help_emptyRole',N'检查该角色是否仍需启用，并按岗位需要分配功能。',N'Check whether the role is still needed and assign functions based on job responsibilities.',N'تحقق من الحاجة إلى إبقاء الدور مفعّلًا وعيّن الوظائف حسب مسؤوليات العمل.'),
    ('Common.Form','UserState',N'用户（{id}，{state}）',N'User ({id}, {state})',N'المستخدم ({id}، {state})'),
    ('Common.Form','Manage',N'{name}管理',N'Manage {name}',N'إدارة {name}'),
    ('Common.Form','Unnamed',N'未命名',N'Unnamed',N'بلا اسم'),
    ('Common.Message','TreeInvalid',N'树数据不完整或响应无效，请重新加载',N'Tree data is incomplete or invalid. Reload the list.',N'بيانات الشجرة غير مكتملة أو غير صالحة. أعد التحميل.'),
    ('Common.Message','TreeDuplicate',N'记录编号无效或重复，请重新加载',N'Invalid or duplicate record ID. Reload the list.',N'رقم السجل غير صالح أو مكرر. أعد التحميل.'),
    ('Common.Message','AuthUnavailable',N'认证服务暂时不可用',N'Authentication service temporarily unavailable',N'خدمة المصادقة غير متاحة مؤقتًا'),
    ('Common.Message','SessionChanged',N'会话已变化',N'Session changed',N'تغيّرت الجلسة'),
    ('Common.Message','LoginInvalid',N'登录响应无效',N'Invalid sign-in response',N'استجابة تسجيل الدخول غير صالحة'),
    ('Common.Message','AccountChanged',N'账号已切换',N'Account switched',N'تم تبديل الحساب'),
    ('Common.Message','LoginFirst',N'请先登录',N'Sign in first',N'سجّل الدخول أولًا'),
    ('Common.Message','AvatarResponse',N'头像文件响应无效',N'Invalid profile picture response',N'استجابة ملف الصورة الشخصية غير صالحة'),
    ('Common.Message','AvatarRead',N'头像读取失败',N'Could not load profile picture',N'تعذر تحميل الصورة الشخصية'),
    ('Common.Message','AvatarContentInvalid',N'无效的头像',N'Invalid profile picture',N'الصورة الشخصية غير صالحة'),
    ('Common.Message','ResourcesResponse',N'语言资源响应无效',N'Invalid translation resource response',N'استجابة موارد الترجمة غير صالحة'),
    ('Common.Message','TimeZoneResponse',N'时区响应无效',N'Invalid time zone response',N'استجابة المنطقة الزمنية غير صالحة'),
    ('Common.Message','LanguageResponse',N'语言响应无效',N'Invalid language response',N'استجابة اللغة غير صالحة'),
    ('Common.Message','AppResponse',N'应用响应无效',N'Invalid application response',N'استجابة التطبيق غير صالحة'),
    ('Common.Message','NoBucket',N'没有可用的存储桶',N'No storage bucket available',N'لا توجد حاوية تخزين متاحة'),
    ('Common.Message','FileExpired',N'登录已失效',N'Session expired',N'انتهت الجلسة'),
    ('Common.Message','FileOpen',N'无法打开文件',N'Unable to open file',N'تعذر فتح الملف'),
    ('Common.Message','FileUpload',N'上传失败',N'Upload failed',N'فشل الرفع');

    DECLARE @added int,@translated int;
    INSERT dbo.tb_Basc_LangItem(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT a.AreaId,s.Code,s.Code,s.Zh,0,0,@creator,@nick,@now FROM @seed s JOIN @areas a ON s.AreaCode=a.AreaCode
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangItem t WHERE t.AreaId=a.AreaId AND t.TextCode=s.Code AND t.IsDeleted=0);
    SET @added=@@ROWCOUNT;
    INSERT dbo.tb_Basc_LangText(LangItemId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT t.Id,v.LanguageId,v.Val,0,@creator,@nick,@now FROM @seed s JOIN @areas a ON s.AreaCode=a.AreaCode
    JOIN dbo.tb_Basc_LangItem t ON t.AreaId=a.AreaId AND t.TextCode=s.Code AND t.IsDeleted=0 AND t.DefaultVal=s.Zh
    CROSS APPLY (VALUES (@en,s.En),(@ar,s.Ar)) v(LanguageId,Val)
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText i WHERE i.LangItemId=t.Id AND i.LanguageId=v.LanguageId AND i.IsDeleted=0);
    SET @translated=@@ROWCOUNT;
    COMMIT;
    SELECT @added NewTexts,@translated NewTranslations;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
