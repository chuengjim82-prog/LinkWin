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
    INSERT @areas(AreaCode,Title) VALUES ('Page.Serv1Kind',N'业务类型页面'),('Page.Serv2Type',N'业务子类页面'),('Page.Serv3Name',N'产品服务页面'),('Page.Serv4Item',N'基础服务页面');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,1,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public frontend areas',1;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Page.Serv1Kind','Title',N'业务类型',N'Business type',N'نوع النشاط'),
    ('Page.Serv1Kind','code',N'编码',N'Code',N'الرمز'),
    ('Page.Serv1Kind','names',N'名称',N'Name',N'الاسم'),
    ('Page.Serv1Kind','sortIndex',N'排序',N'Order',N'الترتيب'),
    ('Page.Serv1Kind','isActived',N'启用',N'Enabled',N'مفعّل'),
    ('Page.Serv1Kind','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.Serv1Kind','Manage',N'管理业务类型',N'Manage business types',N'إدارة أنواع النشاط'),
    ('Page.Serv1Kind','ManageButton',N'管理',N'Manage',N'إدارة'),
    ('Page.Serv1Kind','Back',N'返回产品服务',N'Back to products',N'العودة إلى المنتجات'),
    ('Page.Serv1Kind','Invalid',N'业务类型列表格式不正确',N'Invalid business type list',N'تنسيق قائمة أنواع النشاط غير صالح'),
    ('Page.Serv1Kind','Changed',N'业务类型已发生变化，请重新加载',N'Business types changed. Reload the list.',N'تغيرت أنواع النشاط. أعد تحميل القائمة.'),
    ('Page.Serv1Kind','Incomplete',N'业务类型列表不完整',N'The business type list is incomplete.',N'قائمة أنواع النشاط غير مكتملة.'),
    ('Page.Serv1Kind','Missing',N'目标类别已不可用，请刷新后重试',N'Business type unavailable. Refresh and try again.',N'نوع النشاط غير متاح. حدّث الصفحة وحاول مجددًا.'),
    ('Page.Serv1Kind','Failed',N'业务类型加载失败',N'Could not load business types',N'تعذر تحميل أنواع النشاط'),
    ('Page.Serv1Kind','Retry',N'加载失败，重试',N'Load failed. Retry',N'تعذر التحميل. أعد المحاولة'),
    ('Page.Serv1Kind','None',N'暂无业务类型',N'No business types yet',N'لا توجد أنواع نشاط بعد'),
    ('Page.Serv1Kind','NoMatch',N'未找到匹配的类别',N'No matching business types',N'لا توجد أنواع نشاط مطابقة'),
    ('Page.Serv1Kind','Choose',N'请先选择业务类型',N'Select a business type first',N'اختر نوع النشاط أولًا'),
    ('Page.Serv1Kind','Search',N'搜索{name}名称或编码',N'Search {name} by name or code',N'ابحث عن {name} بالاسم أو الرمز'),
    ('Page.Serv1Kind','NotFound',N'未找到匹配的{name}',N'No matches for {name}',N'لا توجد نتائج مطابقة لـ{name}'),
    ('Page.Serv2Type','Title',N'业务子类',N'Business subtype',N'النوع الفرعي'),
    ('Page.Serv2Type','servKindId',N'业务类型',N'Business type',N'نوع النشاط'),
    ('Page.Serv2Type','code',N'编码',N'Code',N'الرمز'),
    ('Page.Serv2Type','names',N'名称',N'Name',N'الاسم'),
    ('Page.Serv2Type','sortIndex',N'排序',N'Order',N'الترتيب'),
    ('Page.Serv2Type','isActived',N'启用',N'Enabled',N'مفعّل'),
    ('Page.Serv2Type','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.Serv2Type','Guide',N'配置说明',N'Setup guide',N'دليل الإعداد'),
    ('Page.Serv2Type','GuideTitle',N'{name}配置说明',N'Setup guide for {name}',N'دليل إعداد {name}'),
    ('Page.Serv2Type','Empty',N'暂无业务子类',N'No business subtypes yet',N'لا توجد أنواع فرعية بعد'),
    ('Page.Serv2Type','Guide1',N'业务子类用于细分同一业务类型下的业务。下单时，业务子类和产品服务可以独立选择。',N'Subtypes divide a business type into groups. Choose the subtype and product independently on each order.',N'تقسم الأنواع الفرعية النشاط إلى مجموعات. اختر النوع الفرعي والمنتج بشكل مستقل لكل طلب.'),
    ('Page.Serv2Type','Guide2',N'以海运的两种运输方式为例',N'Example: two modes of ocean freight',N'مثال على طريقتين للشحن البحري'),
    ('Page.Serv2Type','Guide3',N'业务类型',N'Business type',N'نوع النشاط'),
    ('Page.Serv2Type','Guide4',N'海运',N'Ocean freight',N'الشحن البحري'),
    ('Page.Serv2Type','Guide5',N'业务子类',N'Business subtype',N'النوع الفرعي'),
    ('Page.Serv2Type','Guide6',N'集装箱、散装船',N'Container, bulk carrier',N'حاويات، سفينة بضائع سائبة'),
    ('Page.Serv2Type','Guide7',N'可共用的产品',N'Shared product',N'منتج مشترك'),
    ('Page.Serv2Type','Guide8',N'清关派送（清派）',N'Customs clearance and delivery',N'التخليص الجمركي والتوصيل'),
    ('Page.Serv2Type','Guide9',N'选择集装箱或散装船时，都可以选择清派，无需分别创建两个清派产品。',N'Both subtypes can use the same clearance and delivery product.',N'يمكن للنوعين الفرعيين استخدام منتج التخليص والتوصيل نفسه.'),
    ('Page.Serv2Type','Guide10',N'如何新增业务子类',N'Add a business subtype',N'إضافة نوع فرعي'),
    ('Page.Serv2Type','Guide11',N'在顶部选择「海运」，进入「业务子类」，搜索要添加的子类型。',N'Select Ocean freight at the top and search for the subtype under Business subtype.',N'اختر الشحن البحري في الأعلى وابحث عن النوع المطلوب في النوع الفرعي.'),
    ('Page.Serv2Type','Guide12',N'点击「新增」，确认业务类型，填写编码、中文名和英文名。',N'Select Add, check the business type, and enter the code and names in Chinese and English.',N'اختر إضافة وتحقق من نوع النشاط وأدخل الرمز والاسم بالصينية والإنجليزية.'),
    ('Page.Serv2Type','Guide13',N'按需设置排序，打开「启用」后保存。每个子类型分别保存一条记录。',N'Set the order if needed, enable the subtype and save. Save each subtype separately.',N'اضبط الترتيب حسب الحاجة ثم فعّل النوع الفرعي واحفظ. احفظ كل نوع فرعي على حدة.'),
    ('Page.Serv2Type','Guide14',N'如果要配置清关、派送等操作，请到「基础服务」中维护。',N'Manage operations such as clearance and delivery under Basic service.',N'أدر عمليات مثل التخليص والتوصيل في الخدمة الأساسية.'),
    ('Page.Serv3Name','Title',N'产品服务',N'Product',N'المنتج'),
    ('Page.Serv3Name','servKindId',N'业务类型',N'Business type',N'نوع النشاط'),
    ('Page.Serv3Name','code',N'编码',N'Code',N'الرمز'),
    ('Page.Serv3Name','names',N'名称',N'Name',N'الاسم'),
    ('Page.Serv3Name','sortIndex',N'排序',N'Order',N'الترتيب'),
    ('Page.Serv3Name','isActived',N'启用',N'Enabled',N'مفعّل'),
    ('Page.Serv3Name','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.Serv3Name','Guide',N'配置说明',N'Setup guide',N'دليل الإعداد'),
    ('Page.Serv3Name','GuideTitle',N'{name}配置说明',N'Setup guide for {name}',N'دليل إعداد {name}'),
    ('Page.Serv3Name','Empty',N'暂无产品服务',N'No products yet',N'لا توجد منتجات بعد'),
    ('Page.Serv3Name','isSale',N'销售',N'Sales',N'المبيعات'),
    ('Page.Serv3Name','isBuy',N'采购',N'Purchasing',N'المشتريات'),
    ('Page.Serv3Name','Usage',N'用途',N'Usage',N'الاستخدام'),
    ('Page.Serv3Name','Unset',N'未设置',N'Not set',N'غير محدد'),
    ('Page.Serv3Name','Category',N'服务分类',N'Service category',N'فئة الخدمة'),
    ('Page.Serv3Name','Mismatch',N'服务类型所属类别不匹配，请检查服务端筛选',N'Unexpected business type. Check the server filter.',N'نوع النشاط غير مطابق. تحقق من عامل تصفية الخادم.'),
    ('Page.Serv3Name','Failed',N'列表加载失败',N'Could not load the list',N'تعذر تحميل القائمة'),
    ('Page.Serv3Name','NoMatch',N'未找到匹配的记录',N'No matching records',N'لم يتم العثور على سجلات مطابقة'),
    ('Page.Serv3Name','Unavailable',N'记录不可用',N'Record unavailable',N'السجل غير متاح'),
    ('Page.Serv3Name','Return',N'当前列表中找不到这条记录，请返回后重新选择。',N'Record not found in this list. Go back and select another record.',N'السجل غير موجود في القائمة. ارجع واختر سجلًا آخر.'),
    ('Page.Serv3Name','Parts',N'组成',N'Components',N'المكونات'),
    ('Page.Serv3Name','Composition',N'服务组成',N'Included services',N'الخدمات المضمنة'),
    ('Page.Serv3Name','Adjust',N'调整',N'Adjust',N'تعديل'),
    ('Page.Serv3Name','NotSelected',N'暂未选择',N'None selected',N'لم يتم الاختيار'),
    ('Page.Serv3Name','WrongProduct',N'服务归属不匹配，请刷新后重试',N'Service does not match. Refresh and retry.',N'الخدمة غير مطابقة. حدّث الصفحة وحاول مجددًا.'),
    ('Page.Serv3Name','Guide1',N'产品服务用于报价和下单。每个产品可以由一项或多项基础服务组成。',N'Products are used in quotes and orders. Each product can include one or more basic services.',N'تُستخدم المنتجات في عروض الأسعار والطلبات. يمكن أن يضم المنتج خدمة أساسية واحدة أو أكثر.'),
    ('Page.Serv3Name','Guide2',N'以海运清派为例',N'Example: ocean freight clearance and delivery',N'مثال على التخليص والتوصيل للشحن البحري'),
    ('Page.Serv3Name','Guide3',N'产品服务',N'Product',N'المنتج'),
    ('Page.Serv3Name','Guide4',N'清关派送（清派）',N'Customs clearance and delivery',N'التخليص الجمركي والتوصيل'),
    ('Page.Serv3Name','Guide5',N'服务组成',N'Included services',N'الخدمات المضمنة'),
    ('Page.Serv3Name','Guide6',N'① 清关 → ② 派送',N'① Customs clearance → ② Delivery',N'① التخليص الجمركي ثم ② التوصيل'),
    ('Page.Serv3Name','Guide7',N'集装箱和散装船都能使用同一个清派产品，只需建一次。',N'Use the same product for container and bulk shipments. Create it once.',N'أنشئ المنتج مرة واحدة واستخدمه لشحن الحاويات والبضائع السائبة.'),
    ('Page.Serv3Name','Guide8',N'如何配置清派产品',N'Set up clearance and delivery',N'إعداد منتج التخليص والتوصيل'),
    ('Page.Serv3Name','Guide9',N'选择「海运」，在「基础服务」中确认清关和派送已启用。',N'Select Ocean freight. Under Basic service, check that Customs clearance and Delivery are enabled.',N'اختر الشحن البحري وتأكد من تفعيل التخليص الجمركي والتوصيل في الخدمة الأساسية.'),
    ('Page.Serv3Name','Guide10',N'回到「产品服务」，点击「新增」，填写编码和名称，按用途打开「销售」或「采购」。',N'Under Product, select Add. Enter a code and name, then enable Sales or Purchasing as needed.',N'في المنتج، اختر إضافة وأدخل الرمز والاسم ثم فعّل المبيعات أو المشتريات حسب الحاجة.'),
    ('Page.Serv3Name','Guide11',N'点击「服务组成」右侧的「调整」，勾选清关和派送后保存。',N'Select Adjust next to Included services, check Customs clearance and Delivery, then save.',N'اختر تعديل بجانب الخدمات المضمنة، وحدد التخليص الجمركي والتوصيل ثم احفظ.'),
    ('Page.Serv3Name','Guide12',N'点击产品卡片上的「组成」，确认清关排在派送之前。执行顺序按数字从小到大排列。',N'Open Components on the product card. Check that clearance comes before delivery. Services run in ascending order.',N'افتح المكونات في بطاقة المنتج. تأكد من أن التخليص يسبق التوصيل. تُنفذ الخدمات بترتيب تصاعدي.'),
    ('Page.Serv3Name','Guide13',N'如果只卖清关，也要为该产品配置一项基础服务「清关」。',N'For a clearance-only product, include Customs clearance as its sole service.',N'إذا كان المنتج للتخليص فقط، فأضف التخليص الجمركي وحده.'),
    ('Page.Serv4Item','Title',N'基础服务',N'Basic service',N'الخدمة الأساسية'),
    ('Page.Serv4Item','servKindId',N'业务类型',N'Business type',N'نوع النشاط'),
    ('Page.Serv4Item','code',N'编码',N'Code',N'الرمز'),
    ('Page.Serv4Item','names',N'名称',N'Name',N'الاسم'),
    ('Page.Serv4Item','sortIndex',N'排序',N'Order',N'الترتيب'),
    ('Page.Serv4Item','isActived',N'启用',N'Enabled',N'مفعّل'),
    ('Page.Serv4Item','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.Serv4Item','Guide',N'配置说明',N'Setup guide',N'دليل الإعداد'),
    ('Page.Serv4Item','GuideTitle',N'{name}配置说明',N'Setup guide for {name}',N'دليل إعداد {name}'),
    ('Page.Serv4Item','Empty',N'暂无基础服务',N'No basic services yet',N'لا توجد خدمات أساسية بعد'),
    ('Page.Serv4Item','None',N'当前业务类型暂无可用的基础服务',N'No basic services available for this business type',N'لا توجد خدمات أساسية متاحة لهذا النوع من النشاط'),
    ('Page.Serv4Item','Disabled',N'停用',N'Disabled',N'معطّل'),
    ('Page.Serv4Item','Unavailable',N'不可用服务 #{id}',N'Unavailable service #{id}',N'خدمة غير متاحة رقم {id}'),
    ('Page.Serv4Item','Guide1',N'基础服务是产品中的具体操作。同一业务类型下，多个产品可以复用同一项基础服务。',N'Basic services are the operations in a product. Products of the same business type can share services.',N'الخدمات الأساسية هي العمليات التي يتضمنها المنتج. يمكن لمنتجات نوع النشاط نفسه مشاركة الخدمات.'),
    ('Page.Serv4Item','Guide2',N'以海运清关为例',N'Example: ocean freight customs clearance',N'مثال على التخليص الجمركي للشحن البحري'),
    ('Page.Serv4Item','Guide3',N'基础服务',N'Basic service',N'الخدمة الأساسية'),
    ('Page.Serv4Item','Guide4',N'清关',N'Customs clearance',N'التخليص الجمركي'),
    ('Page.Serv4Item','Guide5',N'单项产品',N'Single-service product',N'منتج بخدمة واحدة'),
    ('Page.Serv4Item','Guide6',N'清关 → 只需清关',N'Clearance only',N'التخليص فقط'),
    ('Page.Serv4Item','Guide7',N'组合产品',N'Combined product',N'منتج مركّب'),
    ('Page.Serv4Item','Guide8',N'清派 → 清关、派送',N'Clearance and delivery',N'التخليص والتوصيل'),
    ('Page.Serv4Item','Guide9',N'两个产品都用到清关，只需在「基础服务」中建一次。',N'Both products use clearance. Create it just once under Basic service.',N'يستخدم المنتجان التخليص. أنشئه مرة واحدة في الخدمة الأساسية.'),
    ('Page.Serv4Item','Guide10',N'如何添加并复用基础服务',N'Add and reuse a basic service',N'إضافة خدمة أساسية وإعادة استخدامها'),
    ('Page.Serv4Item','Guide11',N'选择「海运」，搜索「清关」。如果已有这项服务，确认它已启用即可。',N'Select Ocean freight and search for Customs clearance. If it exists, check that it is enabled.',N'اختر الشحن البحري وابحث عن التخليص الجمركي. إذا وجدته فتأكد من تفعيله.'),
    ('Page.Serv4Item','Guide12',N'如果没有，点击「新增」，填写编码、中文名和英文名，打开「启用」后保存。',N'Otherwise select Add, enter the code and names in Chinese and English, enable the service and save.',N'وإلا فاختر إضافة وأدخل الرمز والاسم بالصينية والإنجليزية ثم فعّل الخدمة واحفظ.'),
    ('Page.Serv4Item','Guide13',N'切换到「产品服务」，点击目标产品的「组成」，再点击「新增组成」，勾选清关并添加。',N'Under Product, open Components, add a component and select Customs clearance.',N'في المنتج، افتح المكونات وأضف مكونًا واختر التخليص الجمركي.'),
    ('Page.Serv4Item','Guide14',N'基础服务的「排序」控制列表顺序。产品内各项服务的执行顺序在「组成」中调整。',N'Order controls the service list. Set the execution order for each product under Components.',N'يتحكم الترتيب في عرض القائمة. اضبط ترتيب التنفيذ لكل منتج في المكونات.');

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
