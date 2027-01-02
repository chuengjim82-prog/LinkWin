-- 在 LinkWinBase 执行。只补充后台语言资源，保留现有译文和模块配置。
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
    INSERT @areas(AreaCode,Title) VALUES ('Common.Error',N'公共异常'),('Common.Validation',N'公共校验'),('Common.Permission',N'公共权限');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,2,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=2) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public backend areas',1;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Common.Error','ServerError',N'服务器内部错误',N'Internal server error',N'خطأ داخلي في الخادم'),
    ('Common.Error','RecordNotFound',N'记录不存在',N'Record not found',N'السجل غير موجود'),
    ('Common.Error','RecordDeleted',N'记录不存在或已删除',N'The record does not exist or has been deleted.',N'السجل غير موجود أو تم حذفه.'),
    ('Common.Error','InvalidApp',N'所属应用无效',N'Invalid application.',N'التطبيق المحدد غير صالح.'),
    ('Common.Permission','AppAdminDenied',N'无此应用管理权限',N'You cannot manage this application.',N'ليس لديك صلاحية إدارة هذا التطبيق.'),
    ('Common.Permission','NoManagedApps',N'无应用管理权限',N'You cannot manage any applications.',N'ليس لديك صلاحية إدارة أي تطبيق.'),
    ('Common.Permission','AppDenied',N'当前账号未获该系统授权',N'This account does not have access to this system.',N'هذا الحساب غير مخول بالدخول إلى هذا النظام.'),
    ('Common.Permission','InvalidUser',N'用户无效',N'Invalid user.',N'المستخدم غير صالح.'),
    ('Common.Validation','Required',N'此项不能为空',N'This field is required.',N'هذا الحقل مطلوب.'),
    ('Common.Validation','MaxLength',N'长度不能超过 {0} 个字符',N'Use at most {0} characters.',N'يجب ألا يتجاوز الطول {0} حرفًا.'),
    ('Common.Validation','MinLength',N'长度不能少于 {0} 个字符',N'Use at least {0} characters.',N'يجب ألا يقل الطول عن {0} حرفًا.'),
    ('Common.Validation','Email',N'邮箱格式不正确',N'Enter a valid email address.',N'أدخل عنوان بريد إلكتروني صالحًا.'),
    ('Common.Validation','ChineseName',N'请填写中文名称',N'Enter the Chinese name.',N'أدخل الاسم باللغة الصينية.'),
    ('Common.Validation','InvalidDate',N'日期格式无效',N'Invalid date format.',N'تنسيق التاريخ غير صالح.'),
    ('Common.Validation','InvalidFormat',N'格式不正确',N'Invalid format.',N'التنسيق غير صحيح.'),
    ('Common.Validation','InvalidOption',N'请选择有效的选项',N'Select a valid option.',N'اختر خيارًا صالحًا.');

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
