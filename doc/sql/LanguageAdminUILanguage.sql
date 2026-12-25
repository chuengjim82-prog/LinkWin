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
    INSERT @areas(AreaCode,Title) VALUES ('Page.Language',N'语言配置页面'),('Page.LangArea',N'语言模块页面'),('Page.LangText',N'翻译维护页面');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,1,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public frontend areas',1;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Page.Language','Title',N'语言配置',N'Language settings',N'إعدادات اللغات'),
    ('Page.Language','LoadFailed',N'语言配置加载失败',N'Could not load language settings',N'تعذر تحميل إعدادات اللغات'),
    ('Page.Language','ChineseName',N'中文名称',N'Chinese name',N'الاسم بالصينية'),
    ('Page.Language','Code',N'语言编码',N'Language code',N'رمز اللغة'),
    ('Page.Language','Native',N'语言本名',N'Native name',N'الاسم باللغة الأصلية'),
    ('Page.Language','SystemDefault',N'系统默认',N'System default',N'اللغة الافتراضية للنظام'),
    ('Page.Language','Default',N'默认',N'Default',N'افتراضي'),
    ('Page.Language','Direction',N'文字方向',N'Text direction',N'اتجاه النص'),
    ('Page.Language','Rtl',N'从右向左',N'Right to left',N'من اليمين إلى اليسار'),
    ('Page.Language','Ltr',N'从左向右',N'Left to right',N'من اليسار إلى اليمين'),
    ('Page.Language','Sort',N'排序',N'Sort order',N'ترتيب العرض'),
    ('Page.Language','Remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.Language','Required',N'请输入内容',N'Enter a value',N'أدخل قيمة'),
    ('Page.Language','InvalidKey',N'仅支持字母、数字、下划线、点和短横线',N'Use only Latin letters, numbers, underscores, periods and hyphens.',N'استخدم الحروف اللاتينية والأرقام والشرطات السفلية والنقاط والشرطات فقط.'),
    ('Page.Language','EnterSort',N'请输入排序',N'Enter the sort order',N'أدخل ترتيب العرض'),
    ('Page.Language','Edit',N'编辑语言',N'Edit language',N'تعديل اللغة'),
    ('Page.Language','Create',N'新增语言',N'Add language',N'إضافة لغة'),
    ('Page.Language','InvalidCode',N'请输入有效语言编码，例如 en',N'Enter a valid language code, e.g. en',N'أدخل رمز لغة صالحًا مثل en'),
    ('Page.Language','Example',N'例如 en 或 zh-Hant',N'For example, en or zh-Hant',N'مثال: en أو zh-Hant'),
    ('Page.Language','Settings',N'启用、系统默认、从右向左、备注',N'Status, system default, right-to-left text and remarks',N'الحالة واللغة الافتراضية واتجاه النص والملاحظات'),
    ('Page.LangArea','Title',N'语言模块',N'Language modules',N'وحدات اللغة'),
    ('Page.LangArea','Shared',N'公共模块',N'Shared modules',N'الوحدات المشتركة'),
    ('Page.LangArea','Frontend',N'前端',N'Frontend',N'الواجهة الأمامية'),
    ('Page.LangArea','Backend',N'后台',N'Backend',N'الواجهة الخلفية'),
    ('Page.LangArea','Data',N'数据',N'Data',N'البيانات'),
    ('Page.LangArea','AddChild',N'新增下级模块',N'Add submodule',N'إضافة وحدة فرعية'),
    ('Page.LangArea','AddRoot',N'新增顶级模块',N'Add top-level module',N'إضافة وحدة رئيسية'),
    ('Page.LangArea','AddSibling',N'新增同级',N'Add sibling module',N'إضافة وحدة في المستوى نفسه'),
    ('Page.LangArea','AddShared',N'新增公共模块',N'Add shared module',N'إضافة وحدة مشتركة'),
    ('Page.LangArea','AddUnder',N'在{name}下新增模块',N'Add module under {name}',N'إضافة وحدة ضمن {name}'),
    ('Page.LangArea','AddInType',N'在{app}的{type}下新增模块',N'Add a {type} module in {app}',N'إضافة وحدة ضمن {type} في {app}'),
    ('Page.LangArea','EditNamed',N'编辑模块{name}',N'Edit module {name}',N'تعديل وحدة {name}'),
    ('Page.LangArea','DeleteNamed',N'删除模块{name}',N'Delete module {name}',N'حذف وحدة {name}'),
    ('Page.LangArea','DeleteConfirm',N'确认删除模块“{name}”？',N'Delete module “{name}”?',N'هل تريد حذف الوحدة «{name}»؟'),
    ('Page.LangArea','FilterApp',N'筛选应用',N'Filter by application',N'تصفية حسب التطبيق'),
    ('Page.LangArea','FilterType',N'筛选模块类型',N'Filter by module type',N'تصفية حسب نوع الوحدة'),
    ('Page.LangArea','Search',N'搜索模块',N'Search modules',N'البحث في الوحدات'),
    ('Page.LangArea','NoMatch',N'未找到匹配模块',N'No matching modules',N'لا توجد وحدات مطابقة'),
    ('Page.LangArea','Empty',N'暂无语言模块，请在应用下新增模块',N'No modules yet. Add a module under an application.',N'لا توجد وحدات لغة بعد. أضف وحدة ضمن أحد التطبيقات.'),
    ('Page.LangArea','Type',N'模块类型',N'Module type',N'نوع الوحدة'),
    ('Page.LangArea','ChooseType',N'请选择模块类型',N'Select a module type',N'اختر نوع الوحدة'),
    ('Page.LangArea','Locked',N'已有下级模块或语言文本，不能变更类型',N'The type cannot change while the module has submodules or texts.',N'لا يمكن تغيير النوع ما دامت الوحدة تحتوي على وحدات فرعية أو نصوص.'),
    ('Page.LangArea','Parent',N'上级模块',N'Parent module',N'الوحدة الأم'),
    ('Page.LangArea','Root',N'顶级模块',N'Top level',N'المستوى الأعلى'),
    ('Page.LangArea','Edit',N'编辑模块',N'Edit module',N'تعديل الوحدة'),
    ('Page.LangArea','Create',N'新增模块',N'Add module',N'إضافة وحدة'),
    ('Page.LangArea','App',N'所属应用',N'Application',N'التطبيق'),
    ('Page.LangArea','Code',N'模块编码',N'Module code',N'رمز الوحدة'),
    ('Page.LangArea','Name',N'模块名称',N'Module name',N'اسم الوحدة'),
    ('Page.LangText','Title',N'语言维护',N'Translation management',N'إدارة الترجمات'),
    ('Page.LangText','LoadFailed',N'文本加载失败',N'Could not load texts',N'تعذر تحميل النصوص'),
    ('Page.LangText','Search',N'搜索文本',N'Search texts',N'البحث في النصوص'),
    ('Page.LangText','MissingLanguage',N'未翻译语言',N'Missing translation language',N'لغة الترجمة الناقصة'),
    ('Page.LangText','FilterMissing',N'筛选未翻译语言',N'Missing translations in…',N'ترجمات ناقصة باللغة…'),
    ('Page.LangText','MissingFor',N'{name}未翻译',N'Missing in {name}',N'غير مترجم إلى {name}'),
    ('Page.LangText','Create',N'新增文本',N'Add text',N'إضافة نص'),
    ('Page.LangText','DataHint',N'数据文本由所属业务创建和删除',N'Create or delete data texts in their owning business module.',N'تُنشأ نصوص البيانات وتُحذف في وحدة الأعمال التابعة لها.'),
    ('Page.LangText','Code',N'文本编码',N'Text code',N'رمز النص'),
    ('Page.LangText','Name',N'文本名称',N'Text name',N'اسم النص'),
    ('Page.LangText','Original',N'中文原文',N'Chinese source',N'النص الأصلي بالصينية'),
    ('Page.LangText','Untranslated',N'未翻译',N'Untranslated',N'غير مترجم'),
    ('Page.LangText','EditTranslation',N'编辑译文',N'Edit translation',N'تعديل الترجمة'),
    ('Page.LangText','Edit',N'编辑文本',N'Edit text',N'تعديل النص'),
    ('Page.LangText','Module',N'所属模块',N'Module',N'الوحدة');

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
