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
    INSERT @areas(AreaCode,Title) VALUES ('Page.Options',N'选项管理页面'),('Page.FeeUnit',N'费用单位页面'),('Page.FeeItem',N'收支项目页面');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,1,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public frontend areas',1;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Page.Options','Title',N'选项管理',N'Option management',N'إدارة الخيارات'),
    ('Page.Options','Kind',N'选项类别',N'option category',N'فئة خيارات'),
    ('Page.Options','Item',N'选项项目',N'option',N'خيار'),
    ('Page.Options','KindName',N'类别名称',N'Category name',N'اسم الفئة'),
    ('Page.Options','ItemName',N'项目名称',N'Option name',N'اسم الخيار'),
    ('Page.Options','KindCode',N'类别编码',N'Category code',N'رمز الفئة'),
    ('Page.Options','ItemCode',N'项编码',N'Option code',N'رمز الخيار'),
    ('Page.Options','Code',N'编码',N'Code',N'الرمز'),
    ('Page.Options','App',N'所属应用',N'Application',N'التطبيق'),
    ('Page.Options','Category',N'所属类别',N'Category',N'الفئة'),
    ('Page.Options','Public',N'公共',N'Shared',N'مشترك'),
    ('Page.Options','Back',N'返回类别',N'Back to categories',N'العودة إلى الفئات'),
    ('Page.Options','View',N'查看项目',N'View options',N'عرض الخيارات'),
    ('Page.Options','Choose',N'请选择选项类别',N'Select an option category',N'اختر فئة خيارات'),
    ('Page.Options','Failed',N'类别加载失败，请重新展开',N'Could not load categories. Reopen the list to retry.',N'تعذر تحميل الفئات. أعد فتح القائمة للمحاولة مجددًا.'),
    ('Page.Options','sortIndex',N'排序',N'Order',N'الترتيب'),
    ('Page.Options','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.FeeUnit','Title',N'费用单位',N'Fee unit',N'وحدة الرسوم'),
    ('Page.FeeUnit','Tab',N'费用单位',N'Fee units',N'وحدات الرسوم'),
    ('Page.FeeUnit','Manage',N'费用单位管理',N'Manage fee units',N'إدارة وحدات الرسوم'),
    ('Page.FeeUnit','names',N'单位名称',N'Unit name',N'اسم الوحدة'),
    ('Page.FeeUnit','sortIndex',N'排序',N'Order',N'الترتيب'),
    ('Page.FeeUnit','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.FeeUnit','isActived',N'启用',N'Enabled',N'مفعّل'),
    ('Page.FeeUnit','Unavailable',N'单位不可用',N'Unit unavailable',N'الوحدة غير متاحة'),
    ('Page.FeeUnit','Failed',N'费用单位加载失败',N'Could not load fee units',N'تعذر تحميل وحدات الرسوم'),
    ('Page.FeeUnit','Disabled',N'{name}（停用）',N'{name} (disabled)',N'{name} (معطّلة)'),
    ('Page.FeeUnit','Empty',N'暂无费用单位',N'No fee units yet',N'لا توجد وحدات رسوم بعد'),
    ('Page.FeeUnit','Hint',N'填写中文名称，可按需添加译文',N'Enter the Chinese name and add translations as needed.',N'أدخل الاسم بالصينية وأضف الترجمات حسب الحاجة.'),
    ('Page.FeeUnit','First',N'添加第一条费用单位',N'Add the first fee unit',N'أضف أول وحدة رسوم'),
    ('Page.FeeUnit','None',N'暂无可用费用单位',N'No fee units available',N'لا توجد وحدات رسوم متاحة'),
    ('Page.FeeUnit','Reselect',N'请重新选择费用单位',N'Select another fee unit',N'اختر وحدة رسوم أخرى'),
    ('Page.FeeItem','Title',N'收支项目',N'Income and expense item',N'بند الإيرادات والمصروفات'),
    ('Page.FeeItem','Tab',N'收支项目',N'Income and Expense Items',N'بنود الإيرادات والمصروفات'),
    ('Page.FeeItem','Manage',N'收支项目管理',N'Manage income and expense items',N'إدارة بنود الإيرادات والمصروفات'),
    ('Page.FeeItem','names',N'项目名称',N'Item name',N'اسم البند'),
    ('Page.FeeItem','feeUnitId',N'费用单位',N'Fee unit',N'وحدة الرسوم'),
    ('Page.FeeItem','suppType',N'收费对象',N'Billed party',N'الجهة المفوترة'),
    ('Page.FeeItem','isReimb',N'实报实销',N'At actual cost',N'حسب التكلفة الفعلية'),
    ('Page.FeeItem','isSale',N'销售',N'Sales',N'المبيعات'),
    ('Page.FeeItem','isBuy',N'采购',N'Purchasing',N'المشتريات'),
    ('Page.FeeItem','sortIndex',N'排序',N'Order',N'الترتيب'),
    ('Page.FeeItem','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.FeeItem','isActived',N'启用',N'Enabled',N'مفعّل'),
    ('Page.FeeItem','Empty',N'暂无收支项目',N'No income and expense items yet',N'لا توجد بنود إيرادات ومصروفات بعد'),
    ('Page.FeeItem','Hint',N'填写项目名称并选择费用单位',N'Enter an item name and select a fee unit.',N'أدخل اسم البند واختر وحدة الرسوم.'),
    ('Page.FeeItem','First',N'添加第一条收支项目',N'Add the first income and expense item',N'أضف أول بند إيرادات ومصروفات'),
    ('Page.FeeItem','Supplier',N'供应商类别',N'Supplier type',N'نوع المورد'),
    ('Page.FeeItem','SelectSupplier',N'请选择供应商类别',N'Select a supplier type',N'اختر نوع المورد'),
    ('Page.FeeItem','NoSupplier',N'未找到匹配的供应商类别',N'No matching supplier types',N'لم يتم العثور على أنواع موردين مطابقة'),
    ('Page.FeeItem','SupplierChanged',N'供应商类别已发生变化，请重新打开',N'Supplier types changed. Reopen the list.',N'تغيرت أنواع الموردين. أعد فتح القائمة.'),
    ('Page.FeeItem','SupplierFailed',N'供应商类别加载失败',N'Could not load supplier types',N'تعذر تحميل أنواع الموردين');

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
