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
    INSERT @areas(AreaCode,Title) VALUES ('Page.ServiceStatus',N'产品服务状态页面'),('Page.OrderStatus',N'订单状态页面');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,1,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public frontend areas',1;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Page.OrderStatus','Expand',N'展开',N'Expand',N'توسيع'),
    ('Page.OrderStatus','Collapse',N'收起',N'Collapse',N'طي'),
    ('Page.OrderStatus','Name',N'状态名称',N'Status name',N'اسم الحالة'),
    ('Page.OrderStatus','Code',N'状态码',N'Status code',N'رمز الحالة'),
    ('Page.OrderStatus','Value',N'状态值',N'Status value',N'قيمة الحالة'),
    ('Page.OrderStatus','Level',N'状态层级',N'Status level',N'مستوى الحالة'),
    ('Page.OrderStatus','Short',N'层级',N'Level',N'المستوى'),
    ('Page.OrderStatus','One',N'一级',N'L1',N'١'),
    ('Page.OrderStatus','Two',N'二级',N'L2',N'٢'),
    ('Page.OrderStatus','AllLevels',N'全部状态层级',N'All status levels',N'كل مستويات الحالة'),
    ('Page.OrderStatus','Management',N'一级（管理状态）',N'Level 1 (management)',N'المستوى الأول (إداري)'),
    ('Page.OrderStatus','Business',N'二级（业务状态）',N'Level 2 (business)',N'المستوى الثاني (تشغيلي)'),
    ('Page.OrderStatus','Object',N'操作对象',N'Applies to',N'ينطبق على'),
    ('Page.OrderStatus','Order',N'订单',N'Order',N'الطلب'),
    ('Page.OrderStatus','Container',N'集装箱',N'Container',N'الحاوية'),
    ('Page.OrderStatus','Kind',N'业务类型',N'Business type',N'نوع النشاط'),
    ('Page.OrderStatus','Type',N'业务子类',N'Business subtype',N'النوع الفرعي للنشاط'),
    ('Page.OrderStatus','Parent',N'上级状态',N'Parent status',N'الحالة الرئيسية'),
    ('Page.OrderStatus','NextY',N'下一状态 Y',N'Next status (Y)',N'الحالة التالية (Y)'),
    ('Page.OrderStatus','NextN',N'下一状态 N',N'Next status (N)',N'الحالة التالية (N)'),
    ('Page.OrderStatus','CanCancel',N'可否取消',N'Allow cancellation',N'السماح بالإلغاء'),
    ('Page.OrderStatus','Sort',N'排序',N'Sort order',N'ترتيب العرض'),
    ('Page.OrderStatus','Visible',N'显示',N'Visible',N'ظاهر'),
    ('Page.OrderStatus','Finished',N'结束状态',N'Final status',N'حالة نهائية'),
    ('Page.OrderStatus','Remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.OrderStatus','Edit',N'编辑订单状态',N'Edit order status',N'تعديل حالة الطلب'),
    ('Page.OrderStatus','Create',N'新增订单状态',N'Add order status',N'إضافة حالة طلب'),
    ('Page.OrderStatus','AllKinds',N'全部业务类型',N'All business types',N'كل أنواع النشاط'),
    ('Page.OrderStatus','AllTypes',N'全部业务子类',N'All business subtypes',N'كل الأنواع الفرعية للنشاط'),
    ('Page.OrderStatus','ChooseKind',N'请先选择业务类型',N'Select a business type first',N'اختر نوع النشاط أولًا'),
    ('Page.OrderStatus','EnterValue',N'请输入正整数',N'Enter a positive integer',N'أدخل عددًا صحيحًا موجبًا'),
    ('Page.OrderStatus','Positive',N'正整数',N'Positive integer',N'عدد صحيح موجب'),
    ('Page.OrderStatus','CodeRule',N'状态码仅支持字母、数字、点、下划线和短横线',N'Use only English letters, digits, dots, underscores and hyphens',N'استخدم الحروف الإنجليزية والأرقام والنقاط والشرطات السفلية والواصلات فقط'),
    ('Page.OrderStatus','Example',N'例如 Sea.Review',N'Example Sea.Review',N'مثال Sea.Review'),
    ('Page.OrderStatus','NoTransition',N'不流转',N'No transition',N'بدون انتقال'),
    ('Page.OrderStatus','NameInput',N'状态名',N'Status name',N'اسم الحالة'),
    ('Page.OrderStatus','Appearance',N'显示与排序',N'Display and sorting',N'العرض والترتيب'),
    ('Page.OrderStatus','Color',N'显示颜色',N'Display color',N'لون العرض'),
    ('Page.OrderStatus','ChooseColor',N'选择颜色或输入色值',N'Choose a color or enter a value',N'اختر لونًا أو أدخل قيمته'),
    ('Page.OrderStatus','AllBusiness',N'全部业务',N'All types',N'كل الأنشطة'),
    ('Page.OrderStatus','AllSubtypes',N'全部子类',N'All subtypes',N'كل الأنواع الفرعية'),
    ('Page.OrderStatus','ParentShort',N'上级',N'Parent',N'الحالة الرئيسية'),
    ('Page.OrderStatus','CancelAllowed',N'可取消',N'Can cancel',N'يمكن الإلغاء'),
    ('Page.OrderStatus','CancelDenied',N'不可取消',N'Cannot cancel',N'لا يمكن الإلغاء'),
    ('Page.OrderStatus','Hidden',N'隐藏',N'Hidden',N'مخفي'),
    ('Page.OrderStatus','NotFinished',N'非结束状态',N'Not final',N'حالة غير نهائية'),
    ('Page.OrderStatus','LoadFailed',N'加载业务类型失败，请重试',N'Could not load business types. Try again.',N'تعذر تحميل أنواع النشاط. أعد المحاولة.'),
    ('Page.ServiceStatus','Title',N'产品服务状态',N'Product service statuses',N'حالات خدمات المنتجات'),
    ('Page.ServiceStatus','Business',N'业务状态',N'Business status',N'الحالة التشغيلية'),
    ('Page.ServiceStatus','NoMatch',N'未找到匹配的状态',N'No matching statuses',N'لا توجد حالات مطابقة'),
    ('Page.ServiceStatus','Empty',N'该基础服务暂无状态',N'This service has no statuses',N'لا توجد حالات لهذه الخدمة الأساسية'),
    ('Page.ServiceStatus','Link',N'产品服务状态 {name}',N'Service status {name}',N'حالة الخدمة {name}'),
    ('Page.ServiceStatus','Unlink',N'确认解除与「{name}」的关联？',N'Remove the link to “{name}”?',N'هل تريد إلغاء الربط مع «{name}»؟'),
    ('Page.ServiceStatus','LoadFailed',N'状态加载失败，请重试',N'Could not load statuses. Try again.',N'تعذر تحميل الحالات. أعد المحاولة.'),
    ('Page.ServiceStatus','Edit',N'编辑产品服务状态',N'Edit product service status',N'تعديل حالة خدمة المنتج'),
    ('Page.ServiceStatus','Create',N'新增产品服务状态',N'Add product service status',N'إضافة حالة لخدمة المنتج'),
    ('Page.ServiceStatus','Service',N'基础服务',N'Base service',N'الخدمة الأساسية'),
    ('Page.ServiceStatus','Choose',N'请选择业务状态',N'Select a business status',N'اختر حالة تشغيلية'),
    ('Page.ServiceStatus','NoOptions',N'当前基础服务没有可关联的业务状态',N'No business statuses are available to link to this service.',N'لا توجد حالات تشغيلية متاحة للربط بهذه الخدمة.'),
    ('Page.ServiceStatus','Hint',N'可选择适用于当前业务类型且尚未关联的二级业务状态。',N'Choose an unlinked level 2 status that applies to this business type.',N'اختر حالة تشغيلية غير مرتبطة من المستوى الثاني تنطبق على هذا النوع من النشاط.'),
    ('Page.ServiceStatus','SubtypeFailed',N'业务子类加载失败，请重试',N'Could not load business subtypes. Try again.',N'تعذر تحميل الأنواع الفرعية للنشاط. أعد المحاولة.'),
    ('Page.ServiceStatus','Unlinked',N'已解除状态关联',N'Status link removed',N'تم إلغاء ربط الحالة'),
    ('Page.ServiceStatus','Mismatch',N'状态所属基础服务不匹配，请重试',N'The status belongs to another service. Try again.',N'الحالة مرتبطة بخدمة أخرى. أعد المحاولة.');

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
