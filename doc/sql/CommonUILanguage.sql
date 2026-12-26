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
    INSERT @areas(AreaCode,Title) VALUES ('Common.Button',N'公共按钮'),('Common.Form',N'公共表单'),
        ('Common.Table',N'公共列表'),('Common.Message',N'操作提示');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,1,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public frontend areas',1;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Common.Button','Account',N'账号菜单',N'Account menu',N'قائمة الحساب'),
    ('Common.Button','Actions',N'操作',N'Actions',N'الإجراءات'),
    ('Common.Button','AddChild',N'新增子级',N'Add child',N'إضافة عنصر فرعي'),
    ('Common.Button','AddRoot',N'新增顶级',N'Add root',N'إضافة عنصر رئيسي'),
    ('Common.Button','Advanced',N'高级查询',N'Advanced search',N'بحث متقدم'),
    ('Common.Button','Back',N'返回',N'Back',N'رجوع'),
    ('Common.Button','Cancel',N'取消',N'Cancel',N'إلغاء'),
    ('Common.Button','Clear',N'清空',N'Clear',N'مسح'),
    ('Common.Button','ClearSearch',N'清空搜索查看',N'Clear search to view',N'مسح البحث لعرض السجل'),
    ('Common.Button','Close',N'关闭',N'Close',N'إغلاق'),
    ('Common.Button','Collapse',N'收起菜单',N'Collapse menu',N'طي القائمة'),
    ('Common.Button','CollapseAll',N'全部收起',N'Collapse all',N'طي الكل'),
    ('Common.Button','CollapseChildren',N'收起子级',N'Collapse children',N'طي العناصر الفرعية'),
    ('Common.Button','Confirm',N'确定',N'OK',N'موافق'),
    ('Common.Button','ConfirmAction',N'确认',N'Confirm',N'تأكيد'),
    ('Common.Button','ConfirmDelete',N'确认删除？',N'Delete this record?',N'هل تريد حذف هذا السجل؟'),
    ('Common.Button','Copy',N'复制',N'Copy',N'نسخ'),
    ('Common.Button','Create',N'新增',N'Add',N'إضافة'),
    ('Common.Button','Delete',N'删除',N'Delete',N'حذف'),
    ('Common.Button','Details',N'详情',N'Details',N'التفاصيل'),
    ('Common.Button','Disable',N'停用',N'Disable',N'تعطيل'),
    ('Common.Button','Download',N'下载',N'Download',N'تنزيل'),
    ('Common.Button','Edit',N'编辑',N'Edit',N'تعديل'),
    ('Common.Button','Empty',N'暂无数据',N'No data',N'لا توجد بيانات'),
    ('Common.Button','Enable',N'启用',N'Enable',N'تفعيل'),
    ('Common.Button','Expand',N'展开菜单',N'Expand menu',N'توسيع القائمة'),
    ('Common.Button','ExpandAll',N'全部展开',N'Expand all',N'توسيع الكل'),
    ('Common.Button','ExpandChildren',N'展开子级',N'Expand children',N'توسيع العناصر الفرعية'),
    ('Common.Button','Export',N'导出',N'Export',N'تصدير'),
    ('Common.Button','Failed',N'语言加载失败，请重试',N'Could not load languages. Try again.',N'تعذّر تحميل اللغات. أعد المحاولة.'),
    ('Common.Button','Follow',N'跟随系统默认语言',N'Use system default',N'اتباع لغة النظام'),
    ('Common.Button','InvalidUrl',N'（网址未配置或无效）',N' (invalid URL)',N' (رابط غير صالح)'),
    ('Common.Button','Keyword',N'关键字',N'Keyword',N'كلمة البحث'),
    ('Common.Button','KeywordPlaceholder',N'请输入关键字',N'Search',N'بحث'),
    ('Common.Button','Language',N'切换语言',N'Change language',N'تغيير اللغة'),
    ('Common.Button','Loading',N'正在加载…',N'Loading…',N'جارٍ التحميل…'),
    ('Common.Button','Logout',N'退出登录',N'Sign out',N'تسجيل الخروج'),
    ('Common.Button','More',N'更多',N'More',N'المزيد'),
    ('Common.Button','Navigation',N'打开导航菜单',N'Open navigation',N'فتح قائمة التنقل'),
    ('Common.Button','NoApps',N'暂无其他可切换的系统',N'No other apps available',N'لا توجد تطبيقات أخرى'),
    ('Common.Button','Preview',N'预览',N'Preview',N'معاينة'),
    ('Common.Button','Refresh',N'刷新',N'Refresh',N'تحديث'),
    ('Common.Button','Reload',N'重新加载',N'Reload',N'إعادة التحميل'),
    ('Common.Button','Reset',N'重置',N'Reset',N'إعادة تعيين'),
    ('Common.Button','Retry',N'加载失败，请重新展开',N'Reopen to retry',N'أعد الفتح للمحاولة مجددًا'),
    ('Common.Button','Save',N'保存',N'Save',N'حفظ'),
    ('Common.Button','SaveFailed',N'切换语言失败，请重试',N'Could not change language. Try again.',N'تعذّر تغيير اللغة. أعد المحاولة.'),
    ('Common.Button','Search',N'查询',N'Search',N'بحث'),
    ('Common.Button','Submit',N'提交',N'Submit',N'إرسال'),
    ('Common.Button','SwitchApp',N'切换系统',N'Switch app',N'تبديل التطبيق'),
    ('Common.Button','Theme',N'切换主题',N'Change theme',N'تغيير المظهر'),
    ('Common.Button','TryAgain',N'重试',N'Retry',N'إعادة المحاولة'),
    ('Common.Button','Upload',N'上传',N'Upload',N'رفع'),
    ('Common.Button','dark',N'深色主题',N'Dark',N'داكن'),
    ('Common.Button','light',N'浅色主题',N'Light',N'فاتح'),
    ('Common.Button','system',N'跟随系统',N'System',N'النظام'),
    ('Common.Form','Account',N'账号或昵称',N'Account or nickname',N'الحساب أو الاسم المستعار'),
    ('Common.Form','ActionNamed',N'{action}{name}',N'{action} {name}',N'{action} {name}'),
    ('Common.Form','All',N'全部',N'All',N'الكل'),
    ('Common.Form','AllApps',N'全部应用',N'All applications',N'كل التطبيقات'),
    ('Common.Form','AllBuckets',N'全部存储桶',N'All buckets',N'كل حاويات التخزين'),
    ('Common.Form','AllResults',N'全部结果',N'All results',N'كل النتائج'),
    ('Common.Form','AllTypes',N'全部类型',N'All types',N'كل الأنواع'),
    ('Common.Form','App',N'应用',N'Application',N'التطبيق'),
    ('Common.Form','ContinueAdding',N'保存后继续新增',N'Add another after saving',N'إضافة سجل آخر بعد الحفظ'),
    ('Common.Form','DateRange',N'日期范围',N'Date range',N'نطاق التاريخ'),
    ('Common.Form','Disabled',N'已停用',N'Disabled',N'معطّل'),
    ('Common.Form','Enabled',N'已启用',N'Enabled',N'مفعّل'),
    ('Common.Form','EndDate',N'结束日期',N'End date',N'تاريخ الانتهاء'),
    ('Common.Form','Enter',N'请输入{name}',N'Enter {name}',N'أدخل {name}'),
    ('Common.Form','Fill',N'请填写{name}',N'Enter {name}',N'أدخل {name}'),
    ('Common.Form','FilterApp',N'筛选所属应用',N'Filter by application',N'تصفية حسب التطبيق'),
    ('Common.Form','KeywordAll',N'综合关键字',N'Search all fields',N'بحث في جميع الحقول'),
    ('Common.Form','KeywordNamed',N'{name}关键字',N'{name} keyword',N'كلمة البحث في {name}'),
    ('Common.Form','KindSearch',N'搜索业务类型或编码',N'Business type or code',N'نوع النشاط أو رمزه'),
    ('Common.Form','LanguageSearch',N'语言名称或编码',N'Language name or code',N'اسم اللغة أو رمزها'),
    ('Common.Form','Module',N'模块',N'Module',N'الوحدة'),
    ('Common.Form','ModuleSearch',N'搜索模块名称或编码',N'Module name or code',N'اسم الوحدة أو رمزها'),
    ('Common.Form','No',N'否',N'No',N'لا'),
    ('Common.Form','OptionItem',N'选项项目',N'Options',N'الخيارات'),
    ('Common.Form','OptionKind',N'选项类别',N'Option categories',N'فئات الخيارات'),
    ('Common.Form','OrderStatus',N'业务状态定义',N'Business status definition',N'تعريف حالة العمل'),
    ('Common.Form','ParameterSearch',N'参数编码、名称、值或类型',N'Parameter code, name, value or type',N'رمز المعلمة أو اسمها أو قيمتها أو نوعها'),
    ('Common.Form','SearchNamed',N'搜索{name}',N'Search {name}',N'البحث في {name}'),
    ('Common.Form','SearchShort',N'搜索',N'Search',N'بحث'),
    ('Common.Form','Select',N'请选择',N'Select',N'اختر'),
    ('Common.Form','SelectNamed',N'请选择{name}',N'Select {name}',N'اختر {name}'),
    ('Common.Form','Settings',N'更多设置',N'More settings',N'إعدادات إضافية'),
    ('Common.Form','StartDate',N'开始日期',N'Start date',N'تاريخ البدء'),
    ('Common.Form','Status',N'状态',N'Status',N'الحالة'),
    ('Common.Form','StatusSearch',N'搜索状态名称或状态码',N'Status name or code',N'اسم الحالة أو رمزها'),
    ('Common.Form','TextSearch',N'编码、名称、原文或译文',N'Code, name, source or translation',N'الرمز أو الاسم أو النص الأصلي أو الترجمة'),
    ('Common.Form','Yes',N'是',N'Yes',N'نعم'),
    ('Common.Message','Added',N'添加成功',N'Added successfully',N'تمت الإضافة بنجاح'),
    ('Common.Message','Copied',N'已复制',N'Copied',N'تم النسخ'),
    ('Common.Message','Created',N'已创建',N'Created',N'تم الإنشاء'),
    ('Common.Message','DeleteFailed',N'删除失败',N'Could not delete',N'تعذر الحذف'),
    ('Common.Message','DeleteNamed',N'确认删除{type}「{name}」？',N'Delete {type} “{name}”?',N'هل تريد حذف {type} «{name}»؟'),
    ('Common.Message','DeleteRetry',N'删除失败，请重试',N'Could not delete. Try again.',N'تعذر الحذف. أعد المحاولة.'),
    ('Common.Message','Deleted',N'删除成功',N'Deleted successfully',N'تم الحذف بنجاح'),
    ('Common.Message','DeletedShort',N'已删除',N'Deleted',N'تم الحذف'),
    ('Common.Message','FileDeleted',N'文件已删除',N'File deleted',N'تم حذف الملف'),
    ('Common.Message','FileUpdated',N'文件已更新',N'File updated',N'تم تحديث الملف'),
    ('Common.Message','FixTree',N'请先修复层级异常',N'Fix the hierarchy first.',N'صحح التسلسل الهرمي أولًا.'),
    ('Common.Message','LoadFailed',N'加载失败',N'Could not load',N'تعذر التحميل'),
    ('Common.Message','LoadRetry',N'数据加载失败，请重试',N'Could not load data. Try again.',N'تعذر تحميل البيانات. أعد المحاولة.'),
    ('Common.Message','Loading',N'正在加载中',N'Loading…',N'جارٍ التحميل…'),
    ('Common.Message','LoadingHint',N'加载中…',N'Loading…',N'جارٍ التحميل…'),
    ('Common.Message','LoadingShort',N'正在加载',N'Loading…',N'جارٍ التحميل…'),
    ('Common.Message','NotVisible',N'已保存记录不在当前搜索结果中',N'The saved record is outside the current results.',N'السجل المحفوظ ليس ضمن نتائج البحث الحالية.'),
    ('Common.Message','OperationFailed',N'操作失败',N'Operation failed',N'فشلت العملية'),
    ('Common.Message','ReloadCountry',N'重新加载国家',N'Reload countries',N'إعادة تحميل الدول'),
    ('Common.Message','RemoveChildren',N'存在子节点，请先移动或删除子节点',N'Move or delete child items first.',N'انقل العناصر الفرعية أو احذفها أولًا.'),
    ('Common.Message','SaveFailed',N'保存失败',N'Could not save',N'تعذر الحفظ'),
    ('Common.Message','SaveRetry',N'保存失败，请重试',N'Could not save. Try again.',N'تعذر الحفظ. أعد المحاولة.'),
    ('Common.Message','Saved',N'保存成功',N'Saved successfully',N'تم الحفظ بنجاح'),
    ('Common.Message','SavedShort',N'已保存',N'Saved',N'تم الحفظ'),
    ('Common.Message','Submitted',N'提交成功',N'Submitted successfully',N'تم الإرسال بنجاح'),
    ('Common.Message','Updated',N'更新成功',N'Updated successfully',N'تم التحديث بنجاح'),
    ('Common.Message','UploadFailed',N'上传失败',N'Upload failed',N'تعذر الرفع'),
    ('Common.Button','ChangeAvatar',N'更换头像',N'Change profile photo',N'تغيير الصورة الشخصية'),
    ('Common.Message','AvatarInvalid',N'请选择不超过 2 MB 的 JPG、PNG 或 WebP 图片',N'Choose a JPG, PNG or WebP image up to 2 MB',N'اختر صورة JPG أو PNG أو WebP بحجم لا يتجاوز 2 ميغابايت'),
    ('Common.Message','AvatarFailed',N'头像更新失败，请重试',N'Could not update your profile photo. Try again.',N'تعذر تحديث الصورة الشخصية. حاول مرة أخرى.'),
    ('Common.Message','AvatarSaved',N'头像已更新',N'Profile photo updated',N'تم تحديث الصورة الشخصية'),
    ('Common.Message','Uploaded',N'文件上传成功',N'File uploaded',N'تم رفع الملف'),
    ('Common.Table','Containers',N'共 {count} 柜',N'{count} containers',N'عدد الحاويات {count}'),
    ('Common.Table','Icons',N'共 {count} 个图标',N'{count} icons',N'عدد الأيقونات {count}'),
    ('Common.Table','Items',N'共 {count} 项',N'{count} items',N'عدد العناصر {count}'),
    ('Common.Table','Matches',N'匹配 {matches} 项 / 共 {count} 项',N'{matches} matches out of {count}',N'{matches} من أصل {count}'),
    ('Common.Table','Orders',N'共 {count} 单',N'{count} orders',N'عدد الطلبات {count}'),
    ('Common.Table','Range',N'第 {start}–{end} 条 / 总共 {count} 条',N'{start}–{end} of {count}',N'{start}–{end} من {count}'),
    ('Common.Table','Records',N'总共 {count} 条',N'{count} records',N'عدد السجلات {count}'),
    ('Common.Table','Scroll',N'表格横向滚动',N'Scroll table horizontally',N'تمرير الجدول أفقيًا'),
    ('Common.Table','Total',N'共 {count} 条',N'{count} total',N'المجموع {count}'),
    ('Common.Table','TreeIssue',N'层级异常',N'Invalid hierarchy',N'تسلسل هرمي غير صالح');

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
