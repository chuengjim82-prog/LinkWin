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
    INSERT @areas(AreaCode,Title) VALUES ('Page.Country',N'国家信息页面'),('Page.City',N'城市信息页面'),('Page.Currency',N'币种页面');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,1,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public frontend areas',1;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Page.Country','Title',N'国家信息',N'Country',N'الدولة'),
    ('Page.Country','Manage',N'国家信息管理',N'Manage countries',N'إدارة الدول'),
    ('Page.Country','code2',N'二字码',N'Two-letter code',N'رمز من حرفين'),
    ('Page.Country','code3',N'三字码',N'Three-letter code',N'رمز من ثلاثة أحرف'),
    ('Page.Country','names',N'名称',N'Name',N'الاسم'),
    ('Page.Country','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.Country','currency',N'币种',N'Currency',N'العملة'),
    ('Page.Country','timeZone',N'时区',N'Time zone',N'المنطقة الزمنية'),
    ('Page.Country','InvalidNumber',N'时区必须是 -2147483648 至 2147483647 之间的整数',N'Enter an integer from -2147483648 to 2147483647 for the time zone.',N'أدخل عددًا صحيحًا بين ‎-2147483648 و2147483647 للمنطقة الزمنية.'),
    ('Page.Country','Search',N'搜索国家名称或代码',N'Search by country name or code',N'ابحث باسم الدولة أو رمزها'),
    ('Page.Country','NoMatch',N'未找到匹配的国家',N'No matching countries',N'لم يتم العثور على دول مطابقة'),
    ('Page.Country','NoData',N'暂无国家数据',N'No countries available',N'لا توجد دول متاحة'),
    ('Page.Country','Unavailable',N'国家不可用',N'Country unavailable',N'الدولة غير متاحة'),
    ('Page.Country','LoadFailed',N'国家加载失败，{error}',N'Could not load countries. {error}',N'تعذر تحميل الدول. {error}'),
    ('Page.City','Title',N'城市信息',N'City',N'المدينة'),
    ('Page.City','Manage',N'城市信息管理',N'Manage cities',N'إدارة المدن'),
    ('Page.City','names',N'名称',N'Name',N'الاسم'),
    ('Page.City','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.City','nameLc',N'本地名',N'Local name',N'الاسم المحلي'),
    ('Page.City','countryId',N'国家',N'Country',N'الدولة'),
    ('Page.City','InvalidNumber',N'国家必须是安全范围内的整数',N'Enter a country ID within the safe integer range.',N'أدخل معرّف الدولة ضمن نطاق الأعداد الصحيحة الآمنة.'),
    ('Page.Currency','Title',N'币种',N'Currency',N'العملة'),
    ('Page.Currency','ListTitle',N'币种列表',N'Currencies',N'العملات'),
    ('Page.Currency','Manage',N'币种管理',N'Manage currencies',N'إدارة العملات'),
    ('Page.Currency','ListManage',N'币种列表管理',N'Manage currencies',N'إدارة العملات'),
    ('Page.Currency','names',N'名称',N'Name',N'الاسم'),
    ('Page.Currency','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.Currency','code',N'代码',N'Code',N'الرمز'),
    ('Page.Currency','symbol',N'符号',N'Symbol',N'علامة العملة');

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
