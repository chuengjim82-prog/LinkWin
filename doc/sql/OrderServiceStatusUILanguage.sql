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
    INSERT @areas(AreaCode,Title) VALUES ('Page.Serv6Status',N'业务状态定义页面');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,1,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public frontend areas',1;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Page.Serv6Status','Expand',N'展开',N'Expand',N'توسيع'),
    ('Page.Serv6Status','Collapse',N'收起',N'Collapse',N'طي'),
    ('Page.Serv6Status','Name',N'状态名称',N'Status name',N'اسم الحالة'),
    ('Page.Serv6Status','Code',N'状态码',N'Status code',N'رمز الحالة'),
    ('Page.Serv6Status','Value',N'状态值',N'Status value',N'قيمة الحالة'),
    ('Page.Serv6Status','Level',N'状态层级',N'Status level',N'مستوى الحالة'),
    ('Page.Serv6Status','Short',N'层级',N'Level',N'المستوى'),
    ('Page.Serv6Status','TypeShort',N'子类',N'Subtype',N'الفرعي'),
    ('Page.Serv6Status','One',N'一级',N'L1',N'١'),
    ('Page.Serv6Status','Two',N'二级',N'L2',N'٢'),
    ('Page.Serv6Status','AllLevels',N'全部状态层级',N'All status levels',N'كل مستويات الحالة'),
    ('Page.Serv6Status','Management',N'一级（管理状态）',N'Level 1 (management)',N'المستوى الأول (إداري)'),
    ('Page.Serv6Status','Business',N'二级（业务状态）',N'Level 2 (business)',N'المستوى الثاني (تشغيلي)'),
    ('Page.Serv6Status','Object',N'操作对象',N'Applies to',N'ينطبق على'),
    ('Page.Serv6Status','Order',N'订单',N'Order',N'الطلب'),
    ('Page.Serv6Status','Container',N'集装箱',N'Container',N'الحاوية'),
    ('Page.Serv6Status','Kind',N'业务类型',N'Business type',N'نوع النشاط'),
    ('Page.Serv6Status','Type',N'业务子类',N'Business subtype',N'النوع الفرعي للنشاط'),
    ('Page.Serv6Status','Parent',N'上级状态',N'Parent status',N'الحالة الرئيسية'),
    ('Page.Serv6Status','NextY',N'下一状态 Y',N'Next status (Y)',N'الحالة التالية (Y)'),
    ('Page.Serv6Status','NextN',N'下一状态 N',N'Next status (N)',N'الحالة التالية (N)'),
    ('Page.Serv6Status','CanCancel',N'可否取消',N'Allow cancellation',N'السماح بالإلغاء'),
    ('Page.Serv6Status','Sort',N'排序',N'Sort order',N'ترتيب العرض'),
    ('Page.Serv6Status','Visible',N'显示',N'Visible',N'ظاهر'),
    ('Page.Serv6Status','Finished',N'结束状态',N'Final status',N'حالة نهائية'),
    ('Page.Serv6Status','Remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.Serv6Status','Edit',N'编辑业务状态定义',N'Edit business status definition',N'تعديل تعريف حالة العمل'),
    ('Page.Serv6Status','Create',N'新增业务状态定义',N'Add business status definition',N'إضافة تعريف حالة العمل'),
    ('Page.Serv6Status','AllKinds',N'全部业务类型',N'All business types',N'كل أنواع النشاط'),
    ('Page.Serv6Status','AllTypes',N'全部业务子类',N'All business subtypes',N'كل الأنواع الفرعية للنشاط'),
    ('Page.Serv6Status','ChooseKind',N'请先选择业务类型',N'Select a business type first',N'اختر نوع النشاط أولًا'),
    ('Page.Serv6Status','EnterValue',N'请输入正整数',N'Enter a positive integer',N'أدخل عددًا صحيحًا موجبًا'),
    ('Page.Serv6Status','Positive',N'正整数',N'Positive integer',N'عدد صحيح موجب'),
    ('Page.Serv6Status','CodeRule',N'状态码仅支持字母、数字、点、下划线和短横线',N'Use only English letters, digits, dots, underscores and hyphens',N'استخدم الحروف الإنجليزية والأرقام والنقاط والشرطات السفلية والواصلات فقط'),
    ('Page.Serv6Status','Example',N'例如 Sea.Review',N'Example Sea.Review',N'مثال Sea.Review'),
    ('Page.Serv6Status','NoTransition',N'不流转',N'No transition',N'بدون انتقال'),
    ('Page.Serv6Status','NameInput',N'状态名',N'Status name',N'اسم الحالة'),
    ('Page.Serv6Status','Appearance',N'显示与排序',N'Display and sorting',N'العرض والترتيب'),
    ('Page.Serv6Status','Color',N'显示颜色',N'Display color',N'لون العرض'),
    ('Page.Serv6Status','ChooseColor',N'选择颜色或输入色值',N'Choose a color or enter a value',N'اختر لونًا أو أدخل قيمته'),
    ('Page.Serv6Status','AllBusiness',N'全部业务',N'All types',N'كل الأنشطة'),
    ('Page.Serv6Status','AllSubtypes',N'全部子类',N'All subtypes',N'كل الأنواع الفرعية'),
    ('Page.Serv6Status','ParentShort',N'上级',N'Parent',N'الحالة الرئيسية'),
    ('Page.Serv6Status','CancelAllowed',N'可取消',N'Can cancel',N'يمكن الإلغاء'),
    ('Page.Serv6Status','CancelDenied',N'不可取消',N'Cannot cancel',N'لا يمكن الإلغاء'),
    ('Page.Serv6Status','Hidden',N'隐藏',N'Hidden',N'مخفي'),
    ('Page.Serv6Status','NotFinished',N'非结束状态',N'Not final',N'حالة غير نهائية'),
    ('Page.Serv6Status','LoadFailed',N'加载业务类型失败，请重试',N'Could not load business types. Try again.',N'تعذر تحميل أنواع النشاط. أعد المحاولة.'),
    ('Page.Serv6Status','Service',N'基础服务',N'Base service',N'الخدمة الأساسية'),
    ('Page.Serv6Status','General',N'通用',N'General',N'عام'),
    ('Page.Serv6Status','AllServices',N'全部基础服务',N'All base services',N'كل الخدمات الأساسية');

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
