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
    INSERT @areas(AreaCode,Title) VALUES ('Page.User',N'用户管理页面'),('Page.AppsUser',N'应用授权页面');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,1,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public frontend areas',1;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Page.User','Title',N'用户',N'User',N'مستخدم'),
    ('Page.User','Manage',N'用户管理',N'Manage users',N'إدارة المستخدمين'),
    ('Page.User','userName',N'用户名',N'Username',N'اسم المستخدم'),
    ('Page.User','nickName',N'昵称',N'Nickname',N'الاسم المستعار'),
    ('Page.User','password',N'密码',N'Password',N'كلمة المرور'),
    ('Page.User','avatar',N'头像',N'Avatar',N'الصورة الشخصية'),
    ('Page.User','phone',N'电话',N'Phone',N'الهاتف'),
    ('Page.User','email',N'邮箱',N'Email',N'البريد الإلكتروني'),
    ('Page.User','language',N'默认语言',N'Default language',N'اللغة الافتراضية'),
    ('Page.User','isAdmin',N'管理员',N'Administrator',N'مسؤول'),
    ('Page.User','isActived',N'启用',N'Enabled',N'مفعّل'),
    ('Page.User','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.User','employeeName',N'关联员工',N'Linked employee',N'الموظف المرتبط'),
    ('Page.User','companyName',N'法人公司',N'Legal entity',N'الكيان القانوني'),
    ('Page.User','departmentName',N'主部门',N'Primary department',N'القسم الرئيسي'),
    ('Page.User','grantedApps',N'有效应用',N'Active applications',N'التطبيقات المتاحة'),
    ('Page.User','NoEmployee',N'未关联员工',N'No linked employee',N'لا يوجد موظف مرتبط'),
    ('Page.User','NoApps',N'未授权应用',N'No application access',N'لا توجد صلاحيات للتطبيقات'),
    ('Page.User','Unlinked',N'未关联',N'Not linked',N'غير مرتبط'),
    ('Page.User','CheckEmployee',N'请检查员工是否已关联账号，或刷新重试。',N'Check whether the employee already has an account, or refresh and try again.',N'تحقق مما إذا كان الموظف مرتبطًا بحساب، أو حدّث الصفحة وحاول مرة أخرى.'),
    ('Page.User','ReadOnly',N'admin 用户不可编辑或删除',N'The admin account cannot be edited or deleted.',N'لا يمكن تعديل حساب admin أو حذفه.'),
    ('Page.User','KeepPassword',N'留空则不修改',N'Leave blank to keep the current password',N'اترك الحقل فارغًا للاحتفاظ بكلمة المرور الحالية'),
    ('Page.User','System',N'跟随系统',N'System default',N'حسب النظام'),
    ('Page.User','DefaultLanguage',N'跟随系统默认语言',N'Use the system default language',N'استخدام لغة النظام الافتراضية'),
    ('Page.User','InactiveLanguage',N'已停用（跟随系统）',N'Disabled (using system default)',N'معطّلة (تُستخدم لغة النظام)'),
    ('Page.User','Grants',N'系统授权',N'Application access',N'صلاحيات التطبيقات'),
    ('Page.User','Selected',N'已选 {count} 项',N'Selected: {count}',N'عدد التطبيقات المحددة: {count}'),
    ('Page.User','LoadingApps',N'正在加载应用列表…',N'Loading applications…',N'جارٍ تحميل التطبيقات…'),
    ('Page.User','LoadFailed',N'应用列表加载失败',N'Could not load applications',N'تعذر تحميل التطبيقات'),
    ('Page.User','EmptyApps',N'暂无可授权的应用',N'No applications available to grant',N'لا توجد تطبيقات متاحة لمنح الصلاحيات'),
    ('Page.AppsUser','Title',N'应用授权',N'Application access',N'صلاحيات التطبيقات'),
    ('Page.AppsUser','Manage',N'应用授权管理',N'Manage application access',N'إدارة صلاحيات التطبيقات'),
    ('Page.AppsUser','Application',N'管理应用',N'Application to manage',N'التطبيق المراد إدارته'),
    ('Page.AppsUser','Policy',N'超级管理员默认拥有全部应用，结束日期当天仍有效。',N'Super administrators have access to all applications. Access includes the end date.',N'للمسؤولين العامين صلاحية الوصول إلى جميع التطبيقات. تظل الصلاحية سارية حتى نهاية يوم الانتهاء.'),
    ('Page.AppsUser','Search',N'登录账号或昵称',N'Username or nickname',N'اسم المستخدم أو الاسم المستعار'),
    ('Page.AppsUser','Login',N'登录账号',N'Username',N'اسم المستخدم'),
    ('Page.AppsUser','Nickname',N'昵称',N'Nickname',N'الاسم المستعار'),
    ('Page.AppsUser','Status',N'账号状态',N'Account status',N'حالة الحساب'),
    ('Page.AppsUser','Type',N'授权类型',N'Access level',N'نوع الصلاحية'),
    ('Page.AppsUser','Period',N'有效期',N'Validity period',N'فترة الصلاحية'),
    ('Page.AppsUser','None',N'未授权',N'No access',N'لا توجد صلاحية'),
    ('Page.AppsUser','Admin',N'应用管理员',N'Application administrator',N'مسؤول التطبيق'),
    ('Page.AppsUser','Standard',N'普通访问',N'Standard access',N'وصول عادي'),
    ('Page.AppsUser','Unlimited',N'不限',N'No limit',N'بلا حد'),
    ('Page.AppsUser','Range',N'{start} 至 {end}',N'{start} to {end}',N'من {start} إلى {end}'),
    ('Page.AppsUser','Edit',N'编辑授权',N'Edit access',N'تعديل الصلاحية'),
    ('Page.AppsUser','Grant',N'授权',N'Grant access',N'منح الصلاحية'),
    ('Page.AppsUser','Allow',N'允许访问',N'Allow access',N'السماح بالوصول'),
    ('Page.AppsUser','Revoke',N'确认后将撤销此用户的应用访问权限。',N'Confirming will revoke this user’s access to the application.',N'سيؤدي التأكيد إلى إلغاء صلاحية هذا المستخدم في الوصول إلى التطبيق.'),
    ('Page.AppsUser','LoadFailed',N'无法加载授权信息，请检查管理权限后重试',N'Could not load access details. Check your administrator permissions and try again.',N'تعذر تحميل الصلاحيات. تحقق من صلاحيات الإدارة وحاول مرة أخرى.'),
    ('Page.AppsUser','InvalidDates',N'结束日期不能早于开始日期',N'The end date cannot be earlier than the start date.',N'لا يمكن أن يكون تاريخ الانتهاء قبل تاريخ البدء.'),
    ('Page.AppsUser','Saved',N'授权已更新',N'Access updated',N'تم تحديث الصلاحيات'),
    ('Page.AppsUser','Enabled',N'启用',N'Enabled',N'مفعّل'),
    ('Page.AppsUser','Disabled',N'停用',N'Disabled',N'معطّل');

    DECLARE @added int,@translated int;
    INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT a.AreaId,s.Code,s.Code,s.Zh,0,0,@creator,@nick,@now FROM @seed s JOIN @areas a ON s.AreaCode=a.AreaCode
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText t WHERE t.AreaId=a.AreaId AND t.TextCode=s.Code AND t.IsDeleted=0);
    SET @added=@@ROWCOUNT;
    INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT t.Id,v.LanguageId,v.Val,0,@creator,@nick,@now FROM @seed s JOIN @areas a ON s.AreaCode=a.AreaCode
    JOIN dbo.tb_Basc_LangText t ON t.AreaId=a.AreaId AND t.TextCode=s.Code AND t.IsDeleted=0 AND t.DefaultVal=s.Zh
    CROSS APPLY (VALUES (@en,s.En),(@ar,s.Ar)) v(LanguageId,Val)
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangTextItem i WHERE i.LangTextId=t.Id AND i.LanguageId=v.LanguageId AND i.IsDeleted=0);
    SET @translated=@@ROWCOUNT;
    COMMIT;
    SELECT @added NewTexts,@translated NewTranslations;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
