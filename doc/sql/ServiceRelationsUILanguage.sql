-- 在 LinkWinBase 执行。迁移费用必缴字段键并补充前端语言资源，保留现有译文和模块配置。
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
    INSERT @areas(AreaCode,Title) VALUES ('Page.Serv3Name',N'产品服务页面'),('Page.Serv4ItemAttn',N'产品服务附件页面'),('Page.Serv4ItemCost',N'产品服务费用页面');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,1,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public frontend areas',1;

    -- 沿用原语言记录 ID 和译文，只改系统生成的字段名。
    DECLARE @costArea int=(SELECT AreaId FROM @areas WHERE AreaCode='Page.Serv4ItemCost');
    IF EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText WHERE AreaId=@costArea AND TextCode='isNecessary' AND IsDeleted=0)
    BEGIN
        IF EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText WHERE AreaId=@costArea AND TextCode='isRequired' AND IsDeleted=0)
            THROW 51004,'Duplicate service cost required field labels',1;
        UPDATE dbo.tb_Basc_LangText SET TextCode='isRequired',
            TextName=CASE WHEN TextName='isNecessary' THEN 'isRequired' ELSE TextName END,
            UpdaterId=@creator,UpdaterNic=@nick,UpdateTime=@now
        WHERE AreaId=@costArea AND TextCode='isNecessary' AND IsDeleted=0;
    END;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Page.Serv3Name','PartTitle',N'产品服务组成',N'Product components',N'مكونات المنتج'),
    ('Page.Serv3Name','Sequence',N'执行顺序',N'Execution order',N'ترتيب التنفيذ'),
    ('Page.Serv3Name','Added',N'已添加 {count} 项基础服务',N'Basic services added: {count}',N'عدد الخدمات الأساسية المضافة: {count}'),
    ('Page.Serv3Name','AddFailed',N'添加失败',N'Could not add services',N'تعذرت إضافة الخدمات'),
    ('Page.Serv3Name','AddParts',N'新增产品服务组成',N'Add product components',N'إضافة مكونات المنتج'),
    ('Page.Serv3Name','AddCount',N'添加（{count}）',N'Add ({count})',N'إضافة ({count})'),
    ('Page.Serv3Name','Add',N'添加',N'Add',N'إضافة'),
    ('Page.Serv3Name','Instructions',N'为「{name}」勾选基础服务。新项目按下方顺序追加到已有组成之后。',N'Select basic services for “{name}”. They will be added after existing components in the order shown.',N'اختر الخدمات الأساسية للمنتج «{name}». ستُضاف بعد المكونات الحالية بالترتيب الموضح.'),
    ('Page.Serv3Name','NewPart',N'新增组成',N'Add components',N'إضافة مكونات'),
    ('Page.Serv3Name','EmptyParts',N'暂无组成，点击「新增组成」添加基础服务',N'No components yet. Select Add components to add basic services.',N'لا توجد مكونات بعد. اختر إضافة مكونات لإضافة خدمات أساسية.'),
    ('Page.Serv3Name','EnableFirst',N'请先在当前业务类型下添加并启用基础服务',N'Add and enable basic services for this business type first.',N'أضف الخدمات الأساسية لهذا النوع من النشاط وفعّلها أولًا.'),
    ('Page.Serv3Name','NoMore',N'当前业务类型下暂无可添加的基础服务。',N'No more basic services available for this business type.',N'لا توجد خدمات أساسية أخرى يمكن إضافتها لهذا النوع من النشاط.'),
    ('Page.Serv3Name','InvalidList',N'服务目录格式不正确',N'Invalid service catalog format',N'تنسيق دليل الخدمات غير صالح'),
    ('Page.Serv3Name','ChangedList',N'服务目录已发生变化，请重新加载',N'The service catalog changed. Reload the list.',N'تغير دليل الخدمات. أعد تحميل القائمة.'),
    ('Page.Serv3Name','IncompleteList',N'服务目录不完整',N'The service catalog is incomplete.',N'دليل الخدمات غير مكتمل.'),
    ('Page.Serv3Name','Unclassified',N'未分类',N'Uncategorized',N'غير مصنف'),
    ('Page.Serv3Name','LoadFailed',N'{name}加载失败',N'Could not load {name}',N'تعذر تحميل {name}'),
    ('Page.Serv3Name','MissingTarget',N'目标{name}已不可用，请刷新后重试',N'{name} unavailable. Refresh and retry.',N'لم يعد {name} متاحًا. حدّث الصفحة وحاول مجددًا.'),
    ('Page.Serv3Name','NoEntries',N'暂无{name}',N'No entries for {name}',N'لا توجد سجلات لـ{name}'),
    ('Page.Serv3Name','NoServices',N'当前业务类型暂无{name}',N'No entries for {name} under this business type',N'لا توجد سجلات لـ{name} ضمن نوع النشاط الحالي'),
    ('Page.Serv3Name','WrongService',N'{name}所属基础服务不匹配，请检查服务端筛选',N'Unexpected basic service for {name}. Check the server filter.',N'الخدمة الأساسية غير مطابقة لـ{name}. تحقق من عامل تصفية الخادم.'),
    ('Page.Serv4ItemAttn','Title',N'产品服务附件',N'Service attachment',N'مرفق الخدمة'),
    ('Page.Serv4ItemAttn','Label',N'附件',N'Attachments',N'المرفقات'),
    ('Page.Serv4ItemAttn','servItemId',N'基础服务',N'Basic service',N'الخدمة الأساسية'),
    ('Page.Serv4ItemAttn','servStatusId',N'附件业务状态',N'Attachment stage',N'مرحلة المرفق'),
    ('Page.Serv4ItemAttn','General',N'通用',N'General',N'عام'),
    ('Page.Serv4ItemAttn','EmptyKind',N'该业务类型暂无附件',N'No attachments for this business type',N'لا توجد مرفقات لهذا النشاط'),
    ('Page.Serv4ItemAttn','sortIndex',N'排序',N'Order',N'الترتيب'),
    ('Page.Serv4ItemAttn','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.Serv4ItemAttn','fileName',N'文件名称',N'File name',N'اسم الملف'),
    ('Page.Serv4ItemAttn','fileType',N'文件类型',N'File type',N'نوع الملف'),
    ('Page.Serv4ItemAttn','isNeedful',N'是否必须',N'Required',N'إلزامي'),
    ('Page.Serv4ItemAttn','neAudit',N'需要审核',N'Review required',N'يتطلب مراجعة'),
    ('Page.Serv4ItemAttn','neExtract',N'提取内容',N'Extract content',N'استخراج المحتوى'),
    ('Page.Serv4ItemAttn','NoMatch',N'未找到匹配的附件',N'No matching attachments',N'لا توجد مرفقات مطابقة'),
    ('Page.Serv4ItemAttn','Empty',N'该基础服务暂无附件',N'No attachments for this service',N'لا توجد مرفقات لهذه الخدمة'),
    ('Page.Serv4ItemCost','Title',N'产品服务费用',N'Service fee',N'رسوم الخدمة'),
    ('Page.Serv4ItemCost','Label',N'费用',N'Fees',N'الرسوم'),
    ('Page.Serv4ItemCost','General',N'通用',N'General',N'عام'),
    ('Page.Serv4ItemCost','EmptyKind',N'该业务类型暂无费用',N'No fees for this business type',N'لا توجد رسوم لهذا النشاط'),
    ('Page.Serv4ItemCost','BatchPay',N'本次勾选项目共用',N'Applies to all selected fees',N'ينطبق على جميع الرسوم المحددة'),
    ('Page.Serv4ItemCost','servItemId',N'基础服务',N'Basic service',N'الخدمة الأساسية'),
    ('Page.Serv4ItemCost','sortIndex',N'排序',N'Order',N'الترتيب'),
    ('Page.Serv4ItemCost','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.Serv4ItemCost','feeItemId',N'收支项目',N'Income and expense item',N'بند الإيرادات والمصروفات'),
    ('Page.Serv4ItemCost','payType',N'缴费类型',N'Payment type',N'نوع الدفع'),
    ('Page.Serv4ItemCost','servStatusId',N'缴费业务状态',N'Payment stage',N'مرحلة الدفع'),
    ('Page.Serv4ItemCost','Unrestricted',N'不限定',N'Any stage',N'أي مرحلة'),
    ('Page.Serv4ItemCost','StatusRetry',N'状态加载失败，点击重试',N'Could not load stages. Click to retry.',N'تعذر تحميل المراحل. انقر لإعادة المحاولة.'),
    ('Page.Serv4ItemCost','isRequired',N'是否必缴',N'Mandatory payment',N'الدفع إلزامي'),
    ('Page.Serv4ItemCost','Required',N'必缴',N'Mandatory',N'إلزامي'),
    ('Page.Serv4ItemCost','Optional',N'非必缴',N'Optional',N'اختياري'),
    ('Page.Serv4ItemCost','Search',N'搜索收支项目名称',N'Search by income and expense item name',N'ابحث باسم بند الإيرادات والمصروفات'),
    ('Page.Serv4ItemCost','NoItem',N'未找到匹配的收支项目',N'No matching income and expense items',N'لا توجد بنود إيرادات ومصروفات مطابقة'),
    ('Page.Serv4ItemCost','Invalid',N'收支项目列表格式不正确',N'Invalid income and expense item list',N'تنسيق قائمة بنود الإيرادات والمصروفات غير صالح'),
    ('Page.Serv4ItemCost','Incomplete',N'收支项目列表不完整',N'Incomplete income and expense item list',N'قائمة بنود الإيرادات والمصروفات غير مكتملة'),
    ('Page.Serv4ItemCost','Failed',N'收支项目加载失败',N'Could not load income and expense items',N'تعذر تحميل بنود الإيرادات والمصروفات'),
    ('Page.Serv4ItemCost','NoMatch',N'未找到匹配的费用',N'No matching income and expense items',N'لا توجد بنود إيرادات ومصروفات مطابقة'),
    ('Page.Serv4ItemCost','Empty',N'该基础服务暂无费用',N'No fees for this service',N'لا توجد رسوم لهذه الخدمة');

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
