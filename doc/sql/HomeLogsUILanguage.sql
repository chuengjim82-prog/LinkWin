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
    INSERT @areas(AreaCode,Title) VALUES ('Page.Home',N'首页'),('Page.LogDashboard',N'日志概览页面'),('Page.Log',N'日志查询页面'),('Page.Login',N'登录页面');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,1,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public frontend areas',1;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Page.Login','Storage',N'无法保存或读取登录信息，请检查浏览器存储设置后重新登录',N'Could not save or read sign-in information. Check browser storage settings and sign in again.',N'تعذر حفظ معلومات الدخول أو قراءتها. تحقق من إعدادات التخزين في المتصفح وسجل الدخول مجددًا.'),
    ('Page.Log','id',N'日志编号',N'Log ID',N'معرّف السجل'),
    ('Page.Log','eventId',N'事件编号',N'Event ID',N'معرّف الحدث'),
    ('Page.Log','traceId',N'请求追踪号',N'Trace ID',N'معرّف التتبع'),
    ('Page.Log','serviceName',N'服务',N'Service',N'الخدمة'),
    ('Page.Log','appsId',N'应用ID',N'Application ID',N'معرّف التطبيق'),
    ('Page.Log','appsCode',N'应用编码',N'Application code',N'رمز التطبيق'),
    ('Page.Log','appsName',N'应用名称',N'Application name',N'اسم التطبيق'),
    ('Page.Log','userId',N'用户ID',N'User ID',N'معرّف المستخدم'),
    ('Page.Log','userName',N'登录账号',N'Username',N'اسم المستخدم'),
    ('Page.Log','nickName',N'昵称',N'Nickname',N'الاسم المستعار'),
    ('Page.Log','sessionId',N'会话编号',N'Session ID',N'معرّف الجلسة'),
    ('Page.Log','clientIp',N'客户端IP',N'Client IP',N'عنوان IP للعميل'),
    ('Page.Log','createTime',N'创建时间',N'Created at',N'وقت الإنشاء'),
    ('Page.Log','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.Log','loginType',N'登录类型',N'Sign-in type',N'نوع تسجيل الدخول'),
    ('Page.Log','loginTime',N'登录时间',N'Sign-in time',N'وقت تسجيل الدخول'),
    ('Page.Log','isSuccess',N'是否成功',N'Successful',N'ناجح'),
    ('Page.Log','failReason',N'失败原因',N'Failure reason',N'سبب الفشل'),
    ('Page.Log','browserName',N'浏览器',N'Browser',N'المتصفح'),
    ('Page.Log','osName',N'操作系统',N'Operating system',N'نظام التشغيل'),
    ('Page.Log','deviceType',N'设备类型',N'Device type',N'نوع الجهاز'),
    ('Page.Log','userAgent',N'客户端标识',N'User agent',N'وكيل المستخدم'),
    ('Page.Log','requestMethod',N'请求方式',N'Request method',N'طريقة الطلب'),
    ('Page.Log','requestHost',N'主机',N'Host',N'المضيف'),
    ('Page.Log','requestPath',N'请求路径',N'Request path',N'مسار الطلب'),
    ('Page.Log','requestQuery',N'查询参数',N'Query parameters',N'معلمات الاستعلام'),
    ('Page.Log','requestBody',N'请求内容',N'Request body',N'محتوى الطلب'),
    ('Page.Log','contentType',N'内容类型',N'Content type',N'نوع المحتوى'),
    ('Page.Log','contentLength',N'请求字节',N'Request bytes',N'حجم الطلب بالبايت'),
    ('Page.Log','controllerName',N'控制器',N'Controller',N'وحدة التحكم'),
    ('Page.Log','actionName',N'动作',N'Action',N'الإجراء'),
    ('Page.Log','referer',N'来源路径',N'Referrer',N'المُحيل'),
    ('Page.Log','browserVersion',N'浏览器版本',N'Browser version',N'إصدار المتصفح'),
    ('Page.Log','ipAddress',N'IP归属地',N'IP location',N'موقع عنوان IP'),
    ('Page.Log','isAuthenticated',N'是否登录',N'Signed in',N'تم تسجيل الدخول'),
    ('Page.Log','requestTime',N'请求时间',N'Request time',N'وقت الطلب'),
    ('Page.Log','responseTime',N'响应时间',N'Response time',N'وقت الاستجابة'),
    ('Page.Log','statusCode',N'HTTP状态',N'HTTP status',N'حالة HTTP'),
    ('Page.Log','resultCode',N'业务码',N'Business code',N'رمز نتيجة العملية'),
    ('Page.Log','resultMessage',N'结果消息',N'Result message',N'رسالة النتيجة'),
    ('Page.Log','elapsedMs',N'耗时毫秒',N'Duration (ms)',N'المدة بالمللي ثانية'),
    ('Page.Log','responseLength',N'响应字节',N'Response bytes',N'حجم الاستجابة بالبايت'),
    ('Page.Log','moduleName',N'模块',N'Module',N'الوحدة'),
    ('Page.Log','operationType',N'操作类型',N'Operation type',N'نوع العملية'),
    ('Page.Log','operationName',N'操作名称',N'Operation name',N'اسم العملية'),
    ('Page.Log','businessId',N'业务ID',N'Business ID',N'معرّف المعاملة'),
    ('Page.Log','businessNo',N'业务编号',N'Business number',N'رقم المعاملة'),
    ('Page.Log','operationContent',N'操作说明',N'Operation description',N'وصف العملية'),
    ('Page.Log','exceptionType',N'异常类型',N'Exception type',N'نوع الاستثناء'),
    ('Page.Log','exceptionMessage',N'异常说明',N'Exception description',N'وصف الاستثناء'),
    ('Page.Log','stackTrace',N'异常堆栈',N'Stack trace',N'تتبع المكدس'),
    ('Page.Log','innerException',N'内部异常',N'Inner exception',N'الاستثناء الداخلي'),
    ('Page.Log','databaseName',N'数据库',N'Database',N'قاعدة البيانات'),
    ('Page.Log','tableName',N'表名',N'Table name',N'اسم الجدول'),
    ('Page.Log','tableDesc',N'表说明',N'Table description',N'وصف الجدول'),
    ('Page.Log','recordId',N'记录ID',N'Record ID',N'معرّف السجل'),
    ('Page.Log','changeType',N'变更类型',N'Change type',N'نوع التغيير'),
    ('Page.Log','beforeData',N'变更前',N'Before',N'قبل التغيير'),
    ('Page.Log','afterData',N'变更后',N'After',N'بعد التغيير'),
    ('Page.Log','changedFields',N'变更字段',N'Changed fields',N'الحقول المعدلة'),
    ('Page.Log','LoginSuccess',N'登录成功',N'Sign-in succeeded',N'نجح تسجيل الدخول'),
    ('Page.Log','LoginFail',N'登录失败',N'Sign-in failed',N'فشل تسجيل الدخول'),
    ('Page.Log','Logout',N'退出登录',N'Sign out',N'تسجيل الخروج'),
    ('Page.Log','SsoLogin',N'会话恢复',N'Session restored',N'استعادة الجلسة'),
    ('Page.Log','SessionExpired',N'会话失效',N'Session expired',N'انتهاء الجلسة'),
    ('Page.Log','AccessDenied',N'拒绝访问',N'Access denied',N'رُفض الوصول'),
    ('Page.Log','ChangePassword',N'修改密码',N'Change password',N'تغيير كلمة المرور'),
    ('Page.Log','Create',N'新增',N'Create',N'إضافة'),
    ('Page.Log','Update',N'修改',N'Update',N'تعديل'),
    ('Page.Log','Delete',N'删除',N'Delete',N'حذف'),
    ('Page.Log','SoftDelete',N'逻辑删除',N'Soft delete',N'حذف منطقي'),
    ('Page.Log','Upload',N'上传',N'Upload',N'رفع'),
    ('Page.Log','Download',N'下载',N'Download',N'تنزيل'),
    ('Page.Log','Approve',N'审核',N'Approve',N'اعتماد'),
    ('Page.Log','Unapprove',N'反审核',N'Revoke approval',N'إلغاء الاعتماد'),
    ('Page.Log','Import',N'导入',N'Import',N'استيراد'),
    ('Page.Log','Export',N'导出',N'Export',N'تصدير'),
    ('Page.Log','login',N'登录日志',N'Sign-in logs',N'سجلات تسجيل الدخول'),
    ('Page.Log','access',N'访问日志',N'Access logs',N'سجلات الوصول'),
    ('Page.Log','operation',N'操作日志',N'Operation logs',N'سجلات العمليات'),
    ('Page.Log','exception',N'异常日志',N'Exception logs',N'سجلات الاستثناءات'),
    ('Page.Log','data-change',N'数据变更日志',N'Data change logs',N'سجلات تغييرات البيانات'),
    ('Page.Log','Detail',N'{title}详情',N'{title} details',N'تفاصيل {title}'),
    ('Page.Log','ExceptionSummary',N'异常信息',N'Exception message',N'رسالة الاستثناء'),
    ('Page.Log','Table',N'数据表',N'Table',N'الجدول'),
    ('Page.Log','Field',N'字段',N'Field',N'الحقل'),
    ('Page.Log','Related',N'关联查询',N'Related logs',N'السجلات المرتبطة'),
    ('Page.Log','Time',N'时间',N'Time',N'الوقت'),
    ('Page.Log','User',N'用户',N'User',N'المستخدم'),
    ('Page.Log','Anonymous',N'匿名',N'Anonymous',N'مجهول'),
    ('Page.Log','Duration',N'耗时',N'Duration',N'المدة'),
    ('Page.Log','Result',N'结果',N'Result',N'النتيجة'),
    ('Page.Log','Success',N'成功',N'Success',N'نجاح'),
    ('Page.Log','Failed',N'失败',N'Failure',N'فشل'),
    ('Page.Log','Base',N'管理后台',N'Administration',N'لوحة الإدارة'),
    ('Page.Log','Bzss',N'业务系统',N'Business System',N'نظام الأعمال'),
    ('Page.Log','Fins',N'财务系统',N'Finance System',N'النظام المالي'),
    ('Page.Log','AllEvents',N'全部登录事件',N'All sign-in events',N'كل أحداث تسجيل الدخول'),
    ('Page.Log','Attempts',N'仅登录成功和失败',N'Successful and failed sign-ins only',N'محاولات الدخول الناجحة والفاشلة فقط'),
    ('Page.Log','Account',N'账号或昵称',N'Username or nickname',N'اسم المستخدم أو الاسم المستعار'),
    ('Page.Log','Error',N'日志加载失败，请检查权限或重新查询',N'Could not load logs. Check your permissions or try again.',N'تعذر تحميل السجلات. تحقق من صلاحياتك أو أعد المحاولة.'),
    ('Page.Home','Title',N'首页',N'Home',N'الرئيسية'),
    ('Page.Home','Welcome',N'欢迎，{name}',N'Welcome, {name}',N'مرحبًا، {name}'),
    ('Page.Home','Loading',N'正在加载日志概览…',N'Loading log overview…',N'جارٍ تحميل نظرة عامة على السجلات…'),
    ('Page.Home','App',N'管理工作台',N'Administration',N'لوحة الإدارة'),
    ('Page.LogDashboard','Title',N'日志概览',N'Log overview',N'نظرة عامة على السجلات'),
    ('Page.LogDashboard','login',N'登录次数',N'Sign-ins',N'مرات تسجيل الدخول'),
    ('Page.LogDashboard','access',N'访问次数',N'Requests',N'الطلبات'),
    ('Page.LogDashboard','operation',N'操作次数',N'Operations',N'العمليات'),
    ('Page.LogDashboard','exception',N'异常次数',N'Exceptions',N'الاستثناءات'),
    ('Page.LogDashboard','data-change',N'数据变更',N'Data changes',N'تغييرات البيانات'),
    ('Page.LogDashboard','Recent',N'最近异常',N'Recent exceptions',N'أحدث الاستثناءات'),
    ('Page.LogDashboard','All',N'全部异常',N'All exceptions',N'جميع الاستثناءات'),
    ('Page.LogDashboard','NoExceptions',N'所选时段没有异常',N'No exceptions in this period',N'لا توجد استثناءات في هذه الفترة'),
    ('Page.LogDashboard','Updated',N'{time} 更新',N'Updated at {time}',N'آخر تحديث {time}'),
    ('Page.LogDashboard','Auto',N'每分钟刷新',N'Refreshes every minute',N'تحديث كل دقيقة'),
    ('Page.LogDashboard','Filter',N'筛选应用',N'Filter applications',N'تصفية التطبيقات'),
    ('Page.LogDashboard','Today',N'今日',N'Today',N'اليوم'),
    ('Page.LogDashboard','Week',N'近 7 天',N'Last 7 days',N'آخر 7 أيام'),
    ('Page.LogDashboard','Month',N'近 30 天',N'Last 30 days',N'آخر 30 يومًا'),
    ('Page.LogDashboard','Custom',N'自定义日期',N'Custom dates',N'تواريخ مخصصة'),
    ('Page.LogDashboard','Start',N'开始日期',N'Start date',N'تاريخ البدء'),
    ('Page.LogDashboard','End',N'结束日期',N'End date',N'تاريخ الانتهاء'),
    ('Page.LogDashboard','Refresh',N'刷新统计',N'Refresh statistics',N'تحديث الإحصاءات'),
    ('Page.LogDashboard','Stale',N'刷新失败，保留上次统计结果',N'Refresh failed. Showing the previous results.',N'تعذر التحديث. تُعرض النتائج السابقة.'),
    ('Page.LogDashboard','Error',N'统计加载失败，请检查日志接口或权限',N'Could not load statistics. Check the log service or your permissions.',N'تعذر تحميل الإحصاءات. تحقق من خدمة السجلات أو صلاحياتك.'),
    ('Page.LogDashboard','View',N'查看日志',N'View logs',N'عرض السجلات'),
    ('Page.LogDashboard','Empty',N'所选时段暂无记录',N'No records in this period',N'لا توجد سجلات في هذه الفترة'),
    ('Page.LogDashboard','Trend',N'各应用访问趋势',N'Requests by application',N'الطلبات حسب التطبيق'),
    ('Page.LogDashboard','Unknown',N'未标识应用',N'Unknown application',N'تطبيق غير معروف'),
    ('Page.LogDashboard','Distribution',N'异常类型分布',N'Exceptions by type',N'الاستثناءات حسب النوع'),
    ('Page.LogDashboard','Activity',N'登录活跃度 · 按星期与小时',N'Sign-ins by weekday and hour',N'تسجيلات الدخول حسب اليوم والساعة'),
    ('Page.LogDashboard','Hour',N'{hour}时',N'{hour}:00',N'{hour}:00'),
    ('Page.LogDashboard','Heat',N'{day} {hour} 时 · {count} 次',N'{day} {hour}:00 · {count} sign-ins',N'{day} {hour}:00 · عدد مرات الدخول {count}'),
    ('Page.LogDashboard','High',N'多',N'High',N'مرتفع'),
    ('Page.LogDashboard','Low',N'少',N'Low',N'منخفض'),
    ('Page.LogDashboard','Modules',N'功能模块使用频率',N'Module usage',N'استخدام الوحدات'),
    ('Page.LogDashboard','Count',N'{count} 次',N'Count {count}',N'العدد {count}'),
    ('Page.LogDashboard','Top',N'数据表变更 TOP 10',N'Top 10 tables by changes',N'أكثر 10 جداول تغييرًا'),
    ('Page.LogDashboard','Unclassified',N'未分类',N'Unclassified',N'غير مصنف'),
    ('Page.LogDashboard','Other',N'其他',N'Other',N'أخرى'),
    ('Page.Login','Title',N'用户登录',N'User sign-in',N'تسجيل دخول المستخدم'),
    ('Page.Login','SignIn',N'登录',N'Sign in',N'تسجيل الدخول'),
    ('Page.Login','Busy',N'登录中',N'Signing in',N'جارٍ تسجيل الدخول'),
    ('Page.Login','User',N'用户名',N'Username',N'اسم المستخدم'),
    ('Page.Login','EnterUser',N'请输入用户名',N'Enter your username',N'أدخل اسم المستخدم'),
    ('Page.Login','Password',N'密码',N'Password',N'كلمة المرور'),
    ('Page.Login','EnterPassword',N'请输入密码',N'Enter your password',N'أدخل كلمة المرور'),
    ('Page.Login','Remember',N'记住密码',N'Remember password',N'تذكر كلمة المرور'),
    ('Page.Login','Warning',N'请勿在公共设备上使用',N'Avoid on shared devices',N'تجنب ذلك على الأجهزة المشتركة'),
    ('Page.Login','Success',N'登录成功',N'Signed in',N'تم تسجيل الدخول'),
    ('Page.Login','Failed',N'登录失败',N'Sign-in failed',N'فشل تسجيل الدخول'),
    ('Page.Login','Restore',N'恢复登录失败，请重新登录',N'Could not restore your session. Sign in again.',N'تعذر استعادة الجلسة. سجل الدخول مجددًا.'),
    ('Page.Login','Invalid',N'已记住的账号密码格式异常，请重新输入',N'Saved credentials are invalid. Enter them again.',N'بيانات الدخول المحفوظة غير صالحة. أدخلها مجددًا.'),
    ('Page.Login','Read',N'读取记住的密码失败，请检查浏览器存储设置或清除本站数据',N'Could not read the saved password. Check browser storage or clear site data.',N'تعذرت قراءة كلمة المرور المحفوظة. تحقق من إعدادات التخزين أو امسح بيانات الموقع.'),
    ('Page.Login','Save',N'记住密码失败，请检查浏览器存储设置',N'Could not save the password. Check browser storage settings.',N'تعذر حفظ كلمة المرور. تحقق من إعدادات التخزين في المتصفح.'),
    ('Page.Login','Clear',N'清除记住的密码失败，请检查浏览器存储设置后重试',N'Could not clear the saved password. Check browser storage and retry.',N'تعذر مسح كلمة المرور المحفوظة. تحقق من إعدادات التخزين وأعد المحاولة.'),
    ('Page.Login','Slogan1',N'让工作，',N'Keep work',N'أنجز عملك'),
    ('Page.Login','Slogan2',N'从容有序。',N'organized.',N'بهدوء ونظام.'),
    ('Page.Login','Caption',N'权限与组织管理',N'Permissions and organization',N'إدارة الصلاحيات والهيكل التنظيمي'),
    ('Page.Login','Unavailable',N'原页面不可用，已返回首页',N'The original page is unavailable. Returned to Home.',N'الصفحة الأصلية غير متاحة. عدنا إلى الرئيسية.'),
    ('Page.Login','Load',N'页面信息加载失败',N'Could not load page information',N'تعذر تحميل معلومات الصفحة'),
    ('Page.Login','RetryLoad',N'页面信息加载失败，请重试',N'Could not load page information. Try again.',N'تعذر تحميل معلومات الصفحة. أعد المحاولة.'),
    ('Page.Login','Returning',N'正在返回页面',N'Returning to page…',N'جارٍ الرجوع إلى الصفحة…'),
    ('Page.Login','Recovery',N'浏览器无法保存登录恢复信息，刷新后可能无法返回原页面',N'The browser could not save your return page. Refreshing may lose it.',N'تعذر حفظ صفحة الرجوع في المتصفح. قد تفقدها عند التحديث.'),
    ('Page.Login','Language',N'界面语言',N'Interface language',N'لغة الواجهة');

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
