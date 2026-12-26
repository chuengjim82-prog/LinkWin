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
    INSERT @areas(AreaCode,Title) VALUES ('Page.CrudInfo',N'功能管理页面'),('Page.CrudItem',N'功能接口管理页面'),('Page.DataInfo',N'数据资源管理页面');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,1,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public frontend areas',1;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Page.CrudInfo','Title',N'功能',N'Feature',N'وظيفة'),
    ('Page.CrudInfo','Manage',N'功能管理',N'Manage features',N'إدارة الوظائف'),
    ('Page.CrudInfo','dataInfoId',N'数据资源',N'Data resource',N'مورد البيانات'),
    ('Page.CrudInfo','appsId',N'应用',N'Application',N'التطبيق'),
    ('Page.CrudInfo','parentId',N'上级',N'Parent',N'العنصر الأب'),
    ('Page.CrudInfo','names',N'功能名称',N'Feature name',N'اسم الوظيفة'),
    ('Page.CrudInfo','crudCode',N'功能编码',N'Feature code',N'رمز الوظيفة'),
    ('Page.CrudInfo','crudType',N'功能类型',N'Feature type',N'نوع الوظيفة'),
    ('Page.CrudInfo','sortIndex',N'排序',N'Sort order',N'ترتيب العرض'),
    ('Page.CrudInfo','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.CrudInfo','Menu',N'菜单',N'Menu',N'قائمة'),
    ('Page.CrudInfo','Page',N'页面',N'Page',N'صفحة'),
    ('Page.CrudInfo','Action',N'操作',N'Action',N'إجراء'),
    ('Page.CrudInfo','Root',N'顶级功能',N'Top-level feature',N'وظيفة رئيسية'),
    ('Page.CrudInfo','ResourceHint',N'无业务数据资源时留空。',N'Leave blank if no data resource applies.',N'اترك الحقل فارغًا إذا لم ينطبق أي مورد بيانات.'),
    ('Page.CrudInfo','SelectResource',N'请选择数据资源，可搜索名称或编号',N'Search data resources by name or ID',N'ابحث عن مورد بيانات بالاسم أو المعرّف'),
    ('Page.CrudInfo','ResourceEmpty',N'未找到匹配的数据资源',N'No matching data resources',N'لا توجد موارد بيانات مطابقة'),
    ('Page.CrudInfo','ResourceFailed',N'数据资源加载失败',N'Could not load data resources',N'تعذر تحميل موارد البيانات'),
    ('Page.CrudInfo','ResourceKept',N'数据资源加载失败，已保留原值。',N'Could not load data resources. The original value was kept.',N'تعذر تحميل موارد البيانات. تم الاحتفاظ بالقيمة الأصلية.'),
    ('Page.CrudInfo','ResourceMissing',N'数据资源不存在或已删除，已保留原值；可清空或重新选择。',N'Resource unavailable. The original value was kept. Clear it or select another resource.',N'المورد غير متاح. تم الاحتفاظ بالقيمة الأصلية. يمكنك مسحها أو اختيار مورد آخر.'),
    ('Page.CrudInfo','ResourceLabel',N'{name}（编号：{id}）',N'{name} (ID: {id})',N'{name} (المعرّف: {id})'),
    ('Page.CrudInfo','ResourceUnnamed',N'未命名数据资源',N'Unnamed data resource',N'مورد بيانات بلا اسم'),
    ('Page.CrudInfo','ResourceLoading',N'数据资源正在加载（编号：{id}）',N'Loading data resource (ID: {id})',N'جارٍ تحميل مورد البيانات (المعرّف: {id})'),
    ('Page.CrudInfo','ResourceError',N'数据资源加载失败（编号：{id}）',N'Could not load data resource (ID: {id})',N'تعذر تحميل مورد البيانات (المعرّف: {id})'),
    ('Page.CrudInfo','ResourceGone',N'数据资源不存在（编号：{id}）',N'Data resource not found (ID: {id})',N'مورد البيانات غير موجود (المعرّف: {id})'),
    ('Page.CrudItem','Title',N'功能接口',N'Feature endpoint',N'واجهة وظيفة'),
    ('Page.CrudItem','Manage',N'功能接口管理',N'Manage feature endpoints',N'إدارة واجهات الوظائف'),
    ('Page.CrudItem','crudInfoId',N'功能',N'Feature',N'الوظيفة'),
    ('Page.CrudItem','parentId',N'上级',N'Parent',N'العنصر الأب'),
    ('Page.CrudItem','method',N'方法',N'HTTP method',N'طريقة HTTP'),
    ('Page.CrudItem','action',N'业务动作',N'Business action',N'إجراء العمل'),
    ('Page.CrudItem','apiPath',N'接口路径',N'API path',N'مسار الواجهة'),
    ('Page.CrudItem','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.CrudItem','Root',N'顶级功能接口',N'Top-level endpoint',N'واجهة رئيسية'),
    ('Page.CrudItem','MethodHint',N'请选择方法',N'Select an HTTP method',N'اختر طريقة HTTP'),
    ('Page.CrudItem','Legacy',N'{method}（历史值）',N'{method} (legacy)',N'{method} (قيمة سابقة)'),
    ('Page.CrudItem','PathHint',N'填写接口模板，例如 /api/basc/companies/{id}，不含网关前缀和查询参数。',N'Enter a route template such as /api/basc/companies/{id} without the gateway prefix or query parameters.',N'أدخل قالب المسار مثل /api/basc/companies/{id} دون بادئة البوابة أو معاملات الاستعلام.'),
    ('Page.CrudItem','ActionHint',N'常用动作包括 query、create、edit、delete。',N'Common actions include query, create, edit and delete.',N'تشمل الإجراءات الشائعة query وcreate وedit وdelete.'),
    ('Page.DataInfo','Title',N'数据资源',N'Data resource',N'مورد بيانات'),
    ('Page.DataInfo','Manage',N'数据资源管理',N'Manage data resources',N'إدارة موارد البيانات'),
    ('Page.DataInfo','appsId',N'应用',N'Application',N'التطبيق'),
    ('Page.DataInfo','parentId',N'上级',N'Parent',N'العنصر الأب'),
    ('Page.DataInfo','names',N'资源名称',N'Resource name',N'اسم المورد'),
    ('Page.DataInfo','dataCode',N'资源编码',N'Resource code',N'رمز المورد'),
    ('Page.DataInfo','dataType',N'资源类型',N'Resource type',N'نوع المورد'),
    ('Page.DataInfo','sortIndex',N'排序',N'Sort order',N'ترتيب العرض'),
    ('Page.DataInfo','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.DataInfo','Root',N'顶级数据资源',N'Top-level data resource',N'مورد بيانات رئيسي'),
    ('Page.DataInfo','Directory',N'目录',N'Directory',N'مجلد'),
    ('Page.DataInfo','Resource',N'数据资源',N'Data resource',N'مورد بيانات'),
    ('Page.DataInfo','Source',N'来源',N'Source',N'المصدر'),
    ('Page.DataInfo','System',N'系统预设',N'System preset',N'مُعدّ مسبقًا من النظام'),
    ('Page.DataInfo','Custom',N'自定义',N'Custom',N'مخصص'),
    ('Page.DataInfo','ReadOnly',N'系统预设资源只读',N'System resources are read-only',N'موارد النظام للقراءة فقط');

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
