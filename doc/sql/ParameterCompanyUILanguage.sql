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
    INSERT @areas(AreaCode,Title) VALUES ('Page.Parameter',N'系统参数页面'),('Page.Company',N'公司主体页面');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,1,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public frontend areas',1;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Page.Parameter','Title',N'系统参数',N'System parameters',N'معلمات النظام'),
    ('Page.Parameter','Item',N'参数',N'parameter',N'معلمة'),
    ('Page.Parameter','Shared',N'公共',N'Shared',N'مشترك'),
    ('Page.Parameter','App',N'所属应用',N'Application',N'التطبيق'),
    ('Page.Parameter','Code',N'参数编码',N'Parameter code',N'رمز المعلمة'),
    ('Page.Parameter','Name',N'参数名称',N'Parameter name',N'اسم المعلمة'),
    ('Page.Parameter','Value',N'参数值',N'Parameter value',N'قيمة المعلمة'),
    ('Page.Parameter','Type',N'参数类型',N'Parameter type',N'نوع المعلمة'),
    ('Page.Parameter','BuiltIn',N'系统内置',N'Built-in',N'مدمجة في النظام'),
    ('Page.Parameter','Sort',N'排序',N'Sort order',N'ترتيب العرض'),
    ('Page.Parameter','Remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.Parameter','Empty',N'暂无系统参数',N'No system parameters',N'لا توجد معلمات للنظام'),
    ('Page.Parameter','First',N'添加第一条系统参数',N'Add the first system parameter',N'إضافة أول معلمة للنظام'),
    ('Page.Parameter','LoadFailed',N'参数加载失败',N'Could not load parameters',N'تعذر تحميل المعلمات'),
    ('Page.Parameter','Edit',N'编辑参数',N'Edit parameter',N'تعديل المعلمة'),
    ('Page.Parameter','Create',N'新增参数',N'Add parameter',N'إضافة معلمة'),
    ('Page.Parameter','Protected',N'内置参数不允许删除',N'Built-in parameters cannot be deleted',N'لا يمكن حذف المعلمات المدمجة'),
    ('Page.Parameter','Hint',N'设为内置后，不能删除、取消内置或更改所属应用和编码。',N'Once a parameter is built in, you cannot delete it, undo this setting, or change its application or code.',N'بعد تعيين المعلمة كمعلمة مدمجة، لا يمكنك حذفها أو التراجع عن هذا الإعداد أو تغيير تطبيقها أو رمزها.'),
    ('Page.Company','Title',N'公司',N'company',N'شركة'),
    ('Page.Company','Manage',N'公司管理',N'Manage companies',N'إدارة الشركات'),
    ('Page.Company','cnName',N'中文名',N'Chinese name',N'الاسم بالصينية'),
    ('Page.Company','enName',N'英文名',N'English name',N'الاسم بالإنجليزية'),
    ('Page.Company','statusI',N'状态',N'Status',N'الحالة'),
    ('Page.Company','statusS',N'状态说明',N'Status description',N'وصف الحالة'),
    ('Page.Company','crNumber',N'注册号',N'Registration number',N'رقم التسجيل'),
    ('Page.Company','legalMan',N'法人',N'Legal representative',N'الممثل القانوني'),
    ('Page.Company','regDate',N'注册日期',N'Registration date',N'تاريخ التسجيل'),
    ('Page.Company','countryId',N'国家',N'Country',N'الدولة'),
    ('Page.Company','cityName',N'城市',N'City',N'المدينة'),
    ('Page.Company','address',N'地址',N'Address',N'العنوان'),
    ('Page.Company','phone',N'电话',N'Phone',N'الهاتف'),
    ('Page.Company','email',N'邮箱',N'Email',N'البريد الإلكتروني'),
    ('Page.Company','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.Company','InvalidNumber',N'请输入有效范围内的整数',N'Enter an integer within the allowed range',N'أدخل عددًا صحيحًا ضمن النطاق المسموح به');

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
