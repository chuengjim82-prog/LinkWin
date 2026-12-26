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
    INSERT @areas(AreaCode,Title) VALUES ('Page.Customer',N'客户信息页面'),('Page.Supplier',N'供应商信息页面'),('Page.CsReceiver',N'客户收货地址页面');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,1,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public frontend areas',1;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Page.Customer','Title',N'客户信息',N'Customer',N'العميل'),
    ('Page.Customer','Manage',N'客户信息管理',N'Manage customers',N'إدارة العملاء'),
    ('Page.Customer','countryId',N'国家',N'Country',N'الدولة'),
    ('Page.Customer','contact',N'联系人',N'Contact person',N'جهة الاتصال'),
    ('Page.Customer','phone',N'电话',N'Phone',N'الهاتف'),
    ('Page.Customer','address',N'地址',N'Address',N'العنوان'),
    ('Page.Customer','isActived',N'启用',N'Enabled',N'مفعّل'),
    ('Page.Customer','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.Customer','code',N'编码',N'Code',N'الرمز'),
    ('Page.Customer','nameCn',N'中文名',N'Chinese name',N'الاسم بالصينية'),
    ('Page.Customer','nameEn',N'英文名',N'English name',N'الاسم بالإنجليزية'),
    ('Page.Customer','Name',N'名称',N'Name',N'الاسم'),
    ('Page.Customer','cityName',N'城市',N'City',N'المدينة'),
    ('Page.Customer','email',N'邮箱',N'Email',N'البريد الإلكتروني'),
    ('Page.Customer','saleManId',N'业务员',N'Sales representative',N'مندوب المبيعات'),
    ('Page.Customer','mercherId',N'跟单员',N'Order coordinator',N'مسؤول متابعة الطلبات'),
    ('Page.Customer','LongCity',N'（城市中文名超过 {limit} 个字符）{name}',N'(Chinese city name exceeds {limit} characters) {name}',N'(يتجاوز اسم المدينة بالصينية {limit} حرفًا) {name}'),
    ('Page.Customer','CitySearch',N'搜索城市名称或译名',N'Search by city name or translation',N'ابحث باسم المدينة أو ترجمته'),
    ('Page.Customer','ChooseCountry',N'请先选择国家',N'Select a country first',N'اختر الدولة أولًا'),
    ('Page.Customer','CityNoMatch',N'未找到匹配的城市',N'No matching cities',N'لا توجد مدن مطابقة'),
    ('Page.Customer','CityEmpty',N'该国家暂无城市数据',N'No cities available for this country',N'لا توجد مدن متاحة لهذه الدولة'),
    ('Page.Customer','CityFailed',N'城市加载失败，{error}',N'Could not load cities. {error}',N'تعذر تحميل المدن. {error}'),
    ('Page.Customer','ListInvalid',N'{name}列表格式不正确',N'Invalid list format for {name}',N'تنسيق القائمة غير صالح ({name})'),
    ('Page.Customer','ListChanged',N'{name}列表已变化，请重试',N'List changed. Retry loading {name}.',N'تغيرت القائمة. أعد تحميل {name}.'),
    ('Page.Customer','RowInvalid',N'{name}记录格式不正确',N'Invalid record for {name}',N'سجل غير صالح ({name})'),
    ('Page.Customer','ListDuplicate',N'{name}分页数据重复，请重试',N'Duplicate records. Retry loading {name}.',N'سجلات مكررة. أعد تحميل {name}.'),
    ('Page.Customer','Incomplete',N'{name}列表不完整',N'Incomplete list for {name}',N'القائمة غير مكتملة ({name})'),
    ('Page.Supplier','Title',N'供应商信息',N'Supplier',N'المورد'),
    ('Page.Supplier','Manage',N'供应商信息管理',N'Manage suppliers',N'إدارة الموردين'),
    ('Page.Supplier','countryId',N'国家',N'Country',N'الدولة'),
    ('Page.Supplier','contact',N'联系人',N'Contact person',N'جهة الاتصال'),
    ('Page.Supplier','phone',N'电话',N'Phone',N'الهاتف'),
    ('Page.Supplier','address',N'地址',N'Address',N'العنوان'),
    ('Page.Supplier','isActived',N'启用',N'Enabled',N'مفعّل'),
    ('Page.Supplier','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.Supplier','code',N'编码',N'Code',N'الرمز'),
    ('Page.Supplier','nameCn',N'中文名',N'Chinese name',N'الاسم بالصينية'),
    ('Page.Supplier','nameEn',N'英文名',N'English name',N'الاسم بالإنجليزية'),
    ('Page.Supplier','Name',N'名称',N'Name',N'الاسم'),
    ('Page.Supplier','nameLc',N'本地名',N'Local name',N'الاسم المحلي'),
    ('Page.Supplier','suppType',N'类别',N'Supplier type',N'نوع المورد'),
    ('Page.Supplier','sortIndex',N'排序',N'Order',N'الترتيب'),
    ('Page.Supplier','webUrl',N'网址',N'Website',N'الموقع الإلكتروني'),
    ('Page.CsReceiver','Title',N'客户收货地址',N'Customer delivery address',N'عنوان تسليم العميل'),
    ('Page.CsReceiver','Manage',N'客户收货地址管理',N'Manage customer delivery addresses',N'إدارة عناوين تسليم العملاء'),
    ('Page.CsReceiver','countryId',N'国家',N'Country',N'الدولة'),
    ('Page.CsReceiver','contact',N'联系人',N'Contact person',N'جهة الاتصال'),
    ('Page.CsReceiver','phone',N'电话',N'Phone',N'الهاتف'),
    ('Page.CsReceiver','address',N'地址',N'Address',N'العنوان'),
    ('Page.CsReceiver','isActived',N'启用',N'Enabled',N'مفعّل'),
    ('Page.CsReceiver','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.CsReceiver','customerId',N'客户',N'Customer',N'العميل');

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
