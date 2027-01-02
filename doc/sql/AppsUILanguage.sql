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
    INSERT @areas(AreaCode,Title) VALUES ('Page.AppsInfo',N'应用管理页面'),('Page.AppsMenu',N'菜单管理页面');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,1,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public frontend areas',1;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Page.AppsInfo','Title',N'应用',N'Application',N'تطبيق'),
    ('Page.AppsInfo','Manage',N'应用管理',N'Manage applications',N'إدارة التطبيقات'),
    ('Page.AppsInfo','appsCode',N'应用编码',N'Application code',N'رمز التطبيق'),
    ('Page.AppsInfo','names',N'应用名称',N'Application name',N'اسم التطبيق'),
    ('Page.AppsInfo','appKey',N'AppKey',N'App key',N'مفتاح التطبيق'),
    ('Page.AppsInfo','appSecret',N'密钥',N'App secret',N'المفتاح السري'),
    ('Page.AppsInfo','webUrl',N'应用网址',N'Application URL',N'رابط التطبيق'),
    ('Page.AppsInfo','sortIndex',N'排序',N'Sort order',N'ترتيب العرض'),
    ('Page.AppsInfo','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.AppsInfo','Authorize',N'授权',N'Grant access',N'منح الوصول'),
    ('Page.AppsInfo','KeepSecret',N'留空则不修改',N'Leave blank to keep the current secret',N'اتركه فارغًا للاحتفاظ بالمفتاح الحالي'),
    ('Page.AppsInfo','MaxLength',N'{name}不能超过{max}个字符',N'{name} cannot exceed {max} characters',N'الحد الأقصى لحقل {name} هو {max} حرفًا'),
    ('Page.AppsInfo','Integer',N'请输入有效的整数',N'Enter a valid integer',N'أدخل عددًا صحيحًا صالحًا'),
    ('Page.AppsMenu','Title',N'菜单',N'Menu',N'قائمة'),
    ('Page.AppsMenu','Manage',N'菜单管理',N'Manage menus',N'إدارة القوائم'),
    ('Page.AppsMenu','appsId',N'应用',N'Application',N'التطبيق'),
    ('Page.AppsMenu','crudInfoId',N'功能',N'Feature',N'الوظيفة'),
    ('Page.AppsMenu','parentId',N'上级',N'Parent',N'القائمة الأم'),
    ('Page.AppsMenu','menuCode',N'菜单编码',N'Menu code',N'رمز القائمة'),
    ('Page.AppsMenu','names',N'菜单名称',N'Menu name',N'اسم القائمة'),
    ('Page.AppsMenu','menuType',N'菜单类型',N'Menu type',N'نوع القائمة'),
    ('Page.AppsMenu','iconName',N'图标',N'Icon',N'الأيقونة'),
    ('Page.AppsMenu','routePath',N'路由',N'Route',N'المسار'),
    ('Page.AppsMenu','redirect',N'重定向',N'Redirect',N'إعادة التوجيه'),
    ('Page.AppsMenu','openType',N'打开方式',N'Open mode',N'طريقة الفتح'),
    ('Page.AppsMenu','sortIndex',N'排序',N'Sort order',N'ترتيب العرض'),
    ('Page.AppsMenu','isExpand',N'是否展开',N'Expand by default',N'توسيع افتراضي'),
    ('Page.AppsMenu','isHided',N'隐藏',N'Hidden',N'مخفي'),
    ('Page.AppsMenu','allowAny',N'匿名访问',N'Allow anonymous access',N'السماح بالوصول دون تسجيل الدخول'),
    ('Page.AppsMenu','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.AppsMenu','Directory',N'目录',N'Directory',N'مجلد'),
    ('Page.AppsMenu','Menu',N'菜单',N'Menu',N'قائمة'),
    ('Page.AppsMenu','UnknownType',N'未识别类型',N'Unknown type',N'نوع غير معروف'),
    ('Page.AppsMenu','SelectType',N'请选择菜单类型',N'Select a menu type',N'اختر نوع القائمة'),
    ('Page.AppsMenu','InvalidType',N'原菜单类型无效，请重新选择',N'The saved menu type is invalid. Select another type.',N'نوع القائمة المحفوظ غير صالح. اختر نوعًا آخر.'),
    ('Page.AppsMenu','Root',N'顶级菜单',N'Top level',N'المستوى الأعلى'),
    ('Page.AppsMenu','SelectParent',N'请选择上级或顶级',N'Select a parent or the top level',N'اختر القائمة الأم أو المستوى الأعلى'),
    ('Page.AppsMenu','InvalidParent',N'上级不合法，请重新选择',N'Select a valid parent',N'اختر قائمة أم صالحة'),
    ('Page.AppsMenu','ParentMissing',N'上级不存在',N'Parent not found',N'القائمة الأم غير موجودة'),
    ('Page.AppsMenu','AppLocked',N'存在下级节点，请先调整下级节点后再修改所属应用',N'Move child items before changing the application.',N'انقل العناصر الفرعية قبل تغيير التطبيق.'),
    ('Page.AppsMenu','Integer',N'请输入有效的整数',N'Enter a valid integer',N'أدخل عددًا صحيحًا صالحًا'),
    ('Page.AppsMenu','SelectApp',N'请选择应用，可搜索名称或编号',N'Search applications by name or ID',N'ابحث عن تطبيق بالاسم أو المعرّف'),
    ('Page.AppsMenu','SelectFeature',N'请选择功能，可搜索名称或编码',N'Search features by name or code',N'ابحث عن وظيفة بالاسم أو الرمز'),
    ('Page.AppsMenu','Unnamed',N'未命名功能',N'Unnamed feature',N'وظيفة بلا اسم'),
    ('Page.AppsMenu','Missing',N'不存在或已删除',N'Missing or deleted',N'غير موجود أو محذوف'),
    ('Page.AppsMenu','FeatureFailed',N'功能加载失败',N'Could not load features',N'تعذر تحميل الوظائف'),
    ('Page.AppsMenu','FeatureEmpty',N'未找到匹配的功能',N'No matching features',N'لا توجد وظائف مطابقة'),
    ('Page.AppsMenu','FeatureRetained',N'功能加载失败，已保留原值。',N'Could not load features. The original value was kept.',N'تعذر تحميل الوظائف. تم الاحتفاظ بالقيمة الأصلية.'),
    ('Page.AppsMenu','FeatureMissing',N'功能不存在或已删除，已保留原值；可清空或重新选择。',N'Feature unavailable. The original value was kept. Clear it or select another feature.',N'الوظيفة غير متاحة. تم الاحتفاظ بالقيمة الأصلية. يمكنك مسحها أو اختيار وظيفة أخرى.'),
    ('Page.AppsMenu','ChangeIcon',N'更换图标',N'Change icon',N'تغيير الأيقونة'),
    ('Page.AppsMenu','UnknownIcon',N'未识别图标，重新选择',N'Unknown icon. Select another.',N'أيقونة غير معروفة. اختر أيقونة أخرى.'),
    ('Page.AppsMenu','SelectIcon',N'请选择图标',N'Select an icon',N'اختر أيقونة'),
    ('Page.AppsMenu','IconTitle',N'选择图标',N'Choose an icon',N'اختيار أيقونة'),
    ('Page.AppsMenu','IconSearch',N'搜索图标',N'Search icons',N'البحث عن أيقونات'),
    ('Page.AppsMenu','IconHint',N'搜索英文名称或中文关键词，如 user、用户、锁',N'Search by English name or Chinese keyword, e.g. user or lock',N'ابحث بالاسم الإنجليزي أو بكلمة صينية، مثل user أو lock'),
    ('Page.AppsMenu','All',N'全部',N'All',N'الكل'),
    ('Page.AppsMenu','Outlined',N'线性',N'Outlined',N'محددة'),
    ('Page.AppsMenu','Filled',N'实心',N'Filled',N'ممتلئة'),
    ('Page.AppsMenu','TwoTone',N'双色',N'Two-tone',N'ثنائية اللون'),
    ('Page.AppsMenu','IconList',N'图标候选列表',N'Available icons',N'الأيقونات المتاحة'),
    ('Page.AppsMenu','IconEmpty',N'未找到匹配的图标',N'No matching icons',N'لا توجد أيقونات مطابقة'),
    ('Page.AppsMenu','AppFailed',N'应用加载失败',N'Could not load applications',N'تعذر تحميل التطبيقات'),
    ('Page.AppsMenu','AppEmpty',N'未找到匹配的应用',N'No matching applications',N'لا توجد تطبيقات مطابقة'),
    ('Page.AppsMenu','AppLoading',N'正在加载应用…',N'Loading applications…',N'جارٍ تحميل التطبيقات…'),
    ('Page.AppsMenu','AppMore',N'加载更多应用',N'Load more applications',N'تحميل المزيد من التطبيقات'),
    ('Page.AppsMenu','AppCount',N'已加载全部 {count} 个应用',N'All {count} applications loaded',N'تم تحميل جميع التطبيقات وعددها {count}'),
    ('Page.AppsMenu','AppRetained',N'当前应用名称加载失败，已保留原值。',N'Could not load the application name. The original value was kept.',N'تعذر تحميل اسم التطبيق. تم الاحتفاظ بالقيمة الأصلية.'),
    ('Page.AppsMenu','RetryName',N'重试名称加载',N'Retry loading name',N'إعادة تحميل الاسم'),
    ('Page.AppsMenu','AppMissing',N'应用不存在或已删除，已保留原值；可清空或重新选择。',N'Application unavailable. The original value was kept. Clear it or select another application.',N'التطبيق غير متاح. تم الاحتفاظ بالقيمة الأصلية. يمكنك مسحها أو اختيار تطبيق آخر.'),
    ('Page.AppsMenu','NameFailed',N'名称加载失败',N'Could not load name',N'تعذر تحميل الاسم'),
    ('Page.AppsMenu','Loading',N'正在加载',N'Loading',N'جارٍ التحميل'),
    ('Page.AppsMenu','Cycle',N'自身或上级存在循环关系',N'Cycle in the parent chain',N'حلقة في تسلسل القوائم'),
    ('Page.AppsMenu','MissingAncestor',N'自身或上级的父节点不存在或已删除',N'Parent missing or deleted',N'القائمة الأم غير موجودة أو محذوفة'),
    ('Page.AppsMenu','InvalidAncestor',N'自身或上级的父级编号无效',N'Invalid parent ID',N'معرّف القائمة الأم غير صالح'),
    ('Page.AppsMenu','Self',N'自身或上级指向自己',N'An item is its own parent',N'العنصر يشير إلى نفسه كعنصر أب'),
    ('Page.AppsMenu','CrossApp',N'自身或上级存在跨应用父子关系',N'Parent belongs to another application',N'القائمة الأم تابعة لتطبيق آخر');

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
