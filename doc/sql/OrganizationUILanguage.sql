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
    INSERT @areas(AreaCode,Title) VALUES ('Page.Department',N'组织部门页面'),('Page.Employee',N'员工管理页面'),('Page.Session',N'在线用户页面');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,1,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public frontend areas',1;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Page.Department','Title',N'组织部门',N'Departments',N'الأقسام'),
    ('Page.Department','Edit',N'编辑部门',N'Edit department',N'تعديل القسم'),
    ('Page.Department','Create',N'新增部门',N'Add department',N'إضافة قسم'),
    ('Page.Department','AddRoot',N'新增根节点',N'Add root',N'إضافة جذر'),
    ('Page.Department','Search',N'搜索部门名称或编码',N'Department name or code',N'اسم القسم أو رمزه'),
    ('Page.Department','Inactive',N'（停用）',N' (disabled)',N' (معطّل)'),
    ('Page.Department','DirectorName',N'负责人 {name}',N'Head: {name}',N'المسؤول: {name}'),
    ('Page.Department','Unassigned',N'未指定',N'Not assigned',N'غير محدد'),
    ('Page.Department','Count',N'{count} 人',N'Staff: {count}',N'عدد الموظفين: {count}'),
    ('Page.Department','Include',N'含下级',N'Include subdepartments',N'تضمين الأقسام الفرعية'),
    ('Page.Department','Child',N'新增下级',N'Add subdepartment',N'إضافة قسم فرعي'),
    ('Page.Department','Delete',N'确认删除此部门？',N'Delete this department?',N'هل تريد حذف هذا القسم؟'),
    ('Page.Department','AddExisting',N'添加已有员工',N'Add existing employee',N'إضافة موظف موجود'),
    ('Page.Department','LoadFailed',N'加载组织架构失败，请重试',N'Could not load the organization. Try again.',N'تعذر تحميل الهيكل التنظيمي. حاول مرة أخرى.'),
    ('Page.Department','EditAssignment',N'编辑任职',N'Edit assignment',N'تعديل التكليف'),
    ('Page.Department','Empty',N'请先新增根节点',N'Add a root department first.',N'أضف قسمًا رئيسيًا أولًا.'),
    ('Page.Department','PickEmployee',N'选择员工后设置任职信息',N'Select an employee to set up an assignment',N'اختر موظفًا لإعداد التكليف'),
    ('Page.Department','Parent',N'上级部门',N'Parent department',N'القسم الأعلى'),
    ('Page.Department','Root',N'顶级节点',N'Top level',N'المستوى الأعلى'),
    ('Page.Department','Code',N'部门编码',N'Department code',N'رمز القسم'),
    ('Page.Department','Type',N'部门类型',N'Department type',N'نوع القسم'),
    ('Page.Department','Name',N'部门名称',N'Department name',N'اسم القسم'),
    ('Page.Department','Director',N'部门负责人',N'Department head',N'مسؤول القسم'),
    ('Page.Department','NoDirector',N'暂未指定',N'Not yet assigned',N'لم يُحدد بعد'),
    ('Page.Department','Sort',N'排序',N'Sort order',N'ترتيب العرض'),
    ('Page.Department','Enabled',N'启用',N'Enabled',N'مفعّل'),
    ('Page.Department','Group',N'集团',N'Group',N'مجموعة'),
    ('Page.Department','Region',N'区域',N'Region',N'منطقة'),
    ('Page.Department','Company',N'公司',N'Company',N'شركة'),
    ('Page.Department','Branch',N'分公司',N'Branch',N'فرع'),
    ('Page.Department','Office',N'办事处',N'Office',N'مكتب'),
    ('Page.Department','Division',N'事业部',N'Division',N'قطاع'),
    ('Page.Department','Unit',N'部门',N'Department',N'قسم'),
    ('Page.Department','Team',N'小组',N'Team',N'فريق'),
    ('Page.Department','Remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.Department','Discard',N'放弃未保存的修改？',N'Discard unsaved changes?',N'هل تريد تجاهل التغييرات غير المحفوظة؟'),
    ('Page.Employee','Title',N'员工管理',N'Employees',N'إدارة الموظفين'),
    ('Page.Employee','Create',N'新增员工',N'Add employee',N'إضافة موظف'),
    ('Page.Employee','Edit',N'编辑员工',N'Edit employee',N'تعديل الموظف'),
    ('Page.Employee','Search',N'员工编号、姓名或电话',N'Employee ID, name or phone',N'رقم الموظف أو اسمه أو هاتفه'),
    ('Page.Employee','Basic',N'基本信息',N'Basic information',N'المعلومات الأساسية'),
    ('Page.Employee','Company',N'法人公司',N'Legal entity',N'الكيان القانوني'),
    ('Page.Employee','NoCompany',N'未关联公司',N'No linked company',N'لا توجد شركة مرتبطة'),
    ('Page.Employee','Code',N'员工编号',N'Employee ID',N'رقم الموظف'),
    ('Page.Employee','Name',N'员工姓名',N'Employee name',N'اسم الموظف'),
    ('Page.Employee','EnglishName',N'英文姓名',N'English name',N'الاسم بالإنجليزية'),
    ('Page.Employee','Status',N'员工状态',N'Employment status',N'الحالة الوظيفية'),
    ('Page.Employee','Active',N'在职',N'Active',N'على رأس العمل'),
    ('Page.Employee','Suspended',N'停职',N'Suspended',N'موقوف عن العمل'),
    ('Page.Employee','Left',N'离职',N'Left',N'انتهت الخدمة'),
    ('Page.Employee','Pending',N'待入职',N'Pending start',N'بانتظار المباشرة'),
    ('Page.Employee','Unknown',N'未知',N'Unknown',N'غير معروف'),
    ('Page.Employee','Contact',N'联系电话',N'Contact number',N'رقم الاتصال'),
    ('Page.Employee','Phone',N'电话',N'Phone',N'الهاتف'),
    ('Page.Employee','Email',N'电子邮箱',N'Email',N'البريد الإلكتروني'),
    ('Page.Employee','InvalidEmail',N'请输入有效的电子邮箱',N'Enter a valid email address.',N'أدخل بريدًا إلكترونيًا صالحًا.'),
    ('Page.Employee','Start',N'入职日期',N'Hire date',N'تاريخ الالتحاق'),
    ('Page.Employee','End',N'离职日期',N'Leaving date',N'تاريخ انتهاء الخدمة'),
    ('Page.Employee','Account',N'系统账号',N'System account',N'حساب النظام'),
    ('Page.Employee','User',N'关联用户',N'Linked user',N'المستخدم المرتبط'),
    ('Page.Employee','Unlinked',N'未关联',N'Not linked',N'غير مرتبط'),
    ('Page.Employee','CreateUser',N'从此员工创建登录账号',N'Create a login for this employee',N'إنشاء حساب دخول لهذا الموظف'),
    ('Page.Employee','DisableUser',N'同时停用关联账号并注销全部会话',N'Also disable the linked account and end all its sessions',N'تعطيل الحساب المرتبط وإنهاء جميع جلساته أيضًا'),
    ('Page.Employee','Assignments',N'任职信息',N'Assignments',N'التكليفات'),
    ('Page.Employee','Assignment',N'任职 {number}',N'Assignment {number}',N'التكليف {number}'),
    ('Page.Employee','RemoveConfirm',N'移除此任职？调岗时建议保留原记录并填写结束日期。',N'Remove this assignment? For a transfer, keep the original record and enter an end date.',N'هل تريد إزالة هذا التكليف؟ عند النقل يُفضّل الاحتفاظ بالسجل الأصلي وتحديد تاريخ الانتهاء.'),
    ('Page.Employee','Remove',N'移出',N'Remove',N'إزالة'),
    ('Page.Employee','Department',N'所属部门',N'Department',N'القسم'),
    ('Page.Employee','Assigned',N'任职部门',N'Assigned departments',N'أقسام التكليف'),
    ('Page.Employee','Type',N'任职类型',N'Assignment type',N'نوع التكليف'),
    ('Page.Employee','Regular',N'正式任职',N'Regular',N'رسمي'),
    ('Page.Employee','PartTime',N'兼职',N'Part-time',N'دوام جزئي'),
    ('Page.Employee','Secondment',N'临时借调',N'Temporary secondment',N'إعارة مؤقتة'),
    ('Page.Employee','Primary',N'主部门',N'Primary department',N'القسم الرئيسي'),
    ('Page.Employee','NoPrimary',N'未设置主部门',N'No primary department',N'لم يُحدد قسم رئيسي'),
    ('Page.Employee','Enable',N'启用任职',N'Active assignment',N'تفعيل التكليف'),
    ('Page.Employee','Note',N'任职备注',N'Assignment notes',N'ملاحظات التكليف'),
    ('Page.Employee','Add',N'＋ 添加任职',N'＋ Add assignment',N'＋ إضافة تكليف'),
    ('Page.Session','Title',N'在线用户',N'Online users',N'المستخدمون المتصلون'),
    ('Page.Session','Active',N'{count} 个有效会话',N'Active sessions: {count}',N'الجلسات النشطة: {count}'),
    ('Page.Session','LoadFailed',N'加载会话失败',N'Could not load sessions',N'تعذر تحميل الجلسات'),
    ('Page.Session','Ended',N'会话已注销',N'Session ended',N'تم إنهاء الجلسة'),
    ('Page.Session','Search',N'登录账号或昵称',N'Username or nickname',N'اسم المستخدم أو الاسم المستعار'),
    ('Page.Session','Account',N'登录账号',N'Username',N'اسم المستخدم'),
    ('Page.Session','Nickname',N'昵称',N'Nickname',N'الاسم المستعار'),
    ('Page.Session','LoginTime',N'登录时间',N'Sign-in time',N'وقت تسجيل الدخول'),
    ('Page.Session','LastActive',N'最近刷新',N'Last refresh',N'آخر تحديث'),
    ('Page.Session','ExpiryTime',N'到期时间',N'Expires at',N'وقت انتهاء الصلاحية'),
    ('Page.Session','Login',N'登录',N'Signed in',N'تسجيل الدخول'),
    ('Page.Session','Expiry',N'到期',N'Expires',N'انتهاء الصلاحية'),
    ('Page.Session','Current',N'当前会话',N'Current session',N'الجلسة الحالية'),
    ('Page.Session','Confirm',N'确认将 {name} 的此会话下线？',N'End this session for {name}?',N'هل تريد إنهاء هذه الجلسة للمستخدم {name}؟'),
    ('Page.Session','End',N'强制下线',N'End session',N'إنهاء الجلسة');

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
