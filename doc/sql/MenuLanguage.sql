-- 在 LinkWinBase 执行。只补充前端语言资源，保留现有译文和菜单权限。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',
        @LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51001,'Language configuration busy',1;
    DECLARE @base int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BASE' AND IsDeleted=0),
        @bzss int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0),
        @creator int,@nick varchar(50),@now datetime=SYSUTCDATETIME(),
        @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0 AND IsActived=1),
        @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0 AND IsActived=1);
    SELECT TOP 1 @creator=Id,@nick=NickName FROM dbo.tb_Auth_User WHERE IsAdmin=1 AND IsDeleted=0 ORDER BY Id;
    IF @base IS NULL OR @bzss IS NULL OR @nick IS NULL OR @en IS NULL OR @ar IS NULL
        THROW 51002,'Missing applications, administrator or languages',1;
    DECLARE @areas TABLE(AppsId int PRIMARY KEY,AreaId int);
    INSERT @areas(AppsId) VALUES (0),(@base),(@bzss);
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT AppsId,0,1,'Common.Menu',N'导航菜单',0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=s.AppsId AND a.AreaCode='Common.Menu' AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=s.AppsId AND a.AreaCode='Common.Menu' AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected frontend areas',1;

    DECLARE @seed TABLE(AppsId int,Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AppsId,Code));
    INSERT @seed VALUES
    (@base,'auth',N'权限管理',N'Access Control',N'إدارة الصلاحيات'),
    (@base,'bass',N'基础资料',N'Master Data',N'البيانات الأساسية'),
    (@base,'auth.users',N'用户列表',N'Users',N'المستخدمون'),
    (@base,'auth.apps-infos',N'应用管理',N'Applications',N'التطبيقات'),
    (@base,'auth.apps-users',N'应用用户',N'Application Users',N'مستخدمو التطبيقات'),
    (@base,'auth.base-roles',N'基础角色',N'Base Roles',N'الأدوار الأساسية'),
    (@base,'auth.crud-infos',N'功能列表',N'Functions',N'الوظائف'),
    (@base,'auth.crud-items',N'功能接口',N'Function APIs',N'واجهات الوظائف'),
    (@base,'auth.apps-menus',N'菜单管理',N'Menus',N'إدارة القوائم'),
    (@base,'auth.crud-roles',N'功能角色',N'Function Roles',N'أدوار الوظائف'),
    (@base,'auth.crud-role-cruds',N'角色功能',N'Role Functions',N'وظائف الأدوار'),
    (@base,'auth.crud-role-users',N'角色用户',N'Role Members',N'أعضاء الأدوار'),
    (@base,'bass.companies',N'公司主体',N'Legal Entities',N'الكيانات القانونية'),
    (@base,'file',N'文件服务',N'File Services',N'خدمات الملفات'),
    (@base,'file.buckets',N'存储桶',N'Storage Buckets',N'حاويات التخزين'),
    (@base,'file.files',N'文件列表',N'Files',N'الملفات'),
    (@base,'file.areas',N'文件夹',N'Folders',N'المجلدات'),
    (@base,'bass.countries',N'国家信息',N'Countries',N'الدول'),
    (@base,'settings.options',N'选项管理',N'Options',N'الخيارات'),
    (@base,'settings.parameters',N'系统参数',N'System Parameters',N'معلمات النظام'),
    (@base,'bass.currencies',N'币种列表',N'Currencies',N'العملات'),
    (@base,'bass.cities',N'城市信息',N'Cities',N'المدن'),
    (@base,'logs',N'系统日志',N'System Logs',N'سجلات النظام'),
    (@base,'logs.login',N'登录日志',N'Sign-in Logs',N'سجلات الدخول'),
    (@base,'logs.access',N'访问日志',N'Access Logs',N'سجلات الوصول'),
    (@base,'logs.operation',N'操作日志',N'Operation Logs',N'سجلات العمليات'),
    (@base,'logs.exception',N'异常日志',N'Exception Logs',N'سجلات الاستثناءات'),
    (@base,'logs.data-change',N'数据变更',N'Data Changes',N'تغييرات البيانات'),
    (0,'home',N'首页',N'Home',N'الرئيسية'),
    (@base,'i18n',N'语言管理',N'Languages',N'إدارة اللغات'),
    (@base,'i18n.languages',N'语言配置',N'Language Settings',N'إعدادات اللغة'),
    (@base,'i18n.texts',N'语言维护',N'Translations',N'الترجمات'),
    (@base,'dev',N'开发管理',N'Development',N'التطوير'),
    (@base,'dev.components',N'组件展示',N'Component Gallery',N'معرض المكونات'),
    (@base,'dev.guide',N'组件手册',N'Component Guide',N'دليل المكونات'),
    (@base,'settings',N'系统设置',N'System Settings',N'إعدادات النظام'),
    (@base,'settings.codex',N'单据编码',N'Document Numbering',N'ترقيم المستندات'),
    (@bzss,'bzss.currencies',N'币种列表',N'Currencies',N'العملات'),
    (@bzss,'bzss.base',N'基础资料',N'Master Data',N'البيانات الأساسية'),
    (@bzss,'bzss.settings',N'系统设置',N'System Settings',N'إعدادات النظام'),
    (@bzss,'bzss.companies',N'公司主体',N'Legal Entities',N'الكيانات القانونية'),
    (@bzss,'bzss.countries',N'国家信息',N'Countries',N'الدول'),
    (@bzss,'bzss.customers',N'客户管理',N'Customers',N'إدارة العملاء'),
    (@bzss,'bzss.customers.info',N'客户信息',N'Customer Details',N'بيانات العملاء'),
    (@bzss,'bzss.customers.receivers',N'客户收货地址',N'Delivery Addresses',N'عناوين التسليم'),
    (@bzss,'bzss.suppliers',N'供应商管理',N'Suppliers',N'إدارة الموردين'),
    (@bzss,'bzss.suppliers.info',N'供应商信息',N'Supplier Details',N'بيانات الموردين'),
    (@bzss,'bzss.cities',N'城市信息',N'Cities',N'المدن'),
    (@bzss,'bzss.serv-kinds',N'产品服务信息',N'Products & Services',N'بيانات المنتجات والخدمات'),
    (@bzss,'bzss.serv',N'产品服务',N'Service Catalog',N'دليل الخدمات'),
    (@bzss,'bzss.serv-attns',N'产品服务附件',N'Service Attachments',N'مرفقات الخدمات'),
    (@bzss,'bzss.fee-items',N'费用项目',N'Fee Items',N'بنود الرسوم'),
    (@bzss,'bzss.serv-costs',N'产品服务费用',N'Service Fees',N'رسوم الخدمات'),
    (@bzss,'bzss.customers.bj-tpls',N'销售报价模板',N'Sales Quote Templates',N'قوالب عروض البيع'),
    (@bzss,'bzss.customers.bj-quotes',N'销售报价管理',N'Sales Quotes',N'عروض أسعار البيع'),
    (@bzss,'bzss.suppliers.cg-bj-tpls',N'采购报价模板',N'Purchase Quote Templates',N'قوالب عروض الشراء'),
    (@bzss,'bzss.suppliers.cg-bj-quotes',N'采购报价管理',N'Purchase Quotes',N'عروض أسعار الشراء'),
    (@bzss,'bzss.customers.consignees',N'提单收件人',N'B/L Consignees',N'المرسل إليهم في بوليصة الشحن'),
    (@bzss,'bzss.customers.consignee-nos',N'清关授权码',N'Clearance Codes',N'رموز تفويض التخليص'),
    (@bzss,'bzss.home',N'首页',N'Home',N'الرئيسية'),
    (@bzss,'bzss.orders',N'订单管理',N'Orders',N'إدارة الطلبات'),
    (@bzss,'bzss.sea-orders',N'海运订单',N'Sea Freight Orders',N'طلبات الشحن البحري'),
    (@bzss,'bzss.order-statuses',N'订单状态',N'Order Statuses',N'حالات الطلبات'),
    (0,'Welcome',N'欢迎，',N'Welcome, ',N'مرحبًا، '),
    (@base,'AppTitle',N'管理工作台',N'Admin Console',N'لوحة الإدارة'),
    (@base,'home.logs',N'日志概览',N'Log Overview',N'نظرة عامة على السجلات'),
    (@bzss,'AppTitle',N'业务系统',N'Operations',N'نظام العمليات'),
    (@bzss,'bzss.sea-orders.new',N'新增海运订单',N'New Sea Freight Order',N'طلب شحن بحري جديد'),
    (@bzss,'bzss.serv-statuses',N'产品服务状态',N'Service Statuses',N'حالات الخدمات');

    -- 完成迁移后菜单从 Auth.AppsMenu 读取。仅保留公用入口、应用标题及独立界面文案。
    IF COL_LENGTH('dbo.tb_Auth_AppsMenu','MenuName') IS NULL
        DELETE FROM @seed WHERE Code NOT IN ('home','Welcome','AppTitle','home.logs','bzss.sea-orders.new');

    DECLARE @added int,@translated int;
    INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT a.AreaId,s.Code,s.Zh,s.Zh,0,0,@creator,@nick,@now FROM @seed s JOIN @areas a ON s.AppsId=a.AppsId
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText t WHERE t.AreaId=a.AreaId AND t.TextCode=s.Code AND t.IsDeleted=0);
    SET @added=@@ROWCOUNT;
    INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT t.Id,v.LanguageId,v.Val,0,@creator,@nick,@now FROM @seed s JOIN @areas a ON s.AppsId=a.AppsId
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
