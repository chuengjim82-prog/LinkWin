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
    INSERT @areas(AreaCode,Title) VALUES ('Page.Bucket',N'存储桶页面'),('Page.FileArea',N'文件夹页面'),('Page.File',N'文件管理页面');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,1,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public frontend areas',1;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Page.Bucket','Title',N'存储桶',N'Bucket',N'حاوية التخزين'),
    ('Page.Bucket','Manage',N'存储桶管理',N'Manage buckets',N'إدارة حاويات التخزين'),
    ('Page.Bucket','Name',N'存储桶名称',N'Bucket name',N'اسم حاوية التخزين'),
    ('Page.Bucket','Kind',N'存储类型',N'Storage type',N'نوع التخزين'),
    ('Page.Bucket','Local',N'本地',N'Local',N'محلي'),
    ('Page.Bucket','Aliyun',N'阿里云',N'Alibaba Cloud',N'سحابة علي بابا'),
    ('Page.Bucket','Tencent',N'腾讯云',N'Tencent Cloud',N'سحابة تينسنت'),
    ('Page.Bucket','Domain',N'绑定域名',N'Bound domain',N'النطاق المرتبط'),
    ('Page.Bucket','Disable',N'停用存储桶',N'Disable bucket',N'تعطيل حاوية التخزين'),
    ('Page.Bucket','DisableConfirm',N'将停用「{name}」。',N'Disable “{name}”?',N'هل تريد تعطيل «{name}»؟'),
    ('Page.Bucket','Delete',N'删除存储桶',N'Delete bucket',N'حذف حاوية التخزين'),
    ('Page.Bucket','DeleteConfirm',N'将标记「{name}」为已删除。',N'Mark “{name}” as deleted?',N'هل تريد وضع علامة محذوف على «{name}»؟'),
    ('Page.Bucket','Search',N'存储桶名称、存储类型、域名或备注',N'Bucket name, storage type, domain or remarks',N'اسم الحاوية أو نوع التخزين أو النطاق أو الملاحظات'),
    ('Page.Bucket','Create',N'添加存储桶',N'Add bucket',N'إضافة حاوية تخزين'),
    ('Page.Bucket','Edit',N'编辑存储桶',N'Edit bucket',N'تعديل حاوية التخزين'),
    ('Page.Bucket','Length',N'长度为 2 到 50 个字符',N'Enter 2 to 50 characters',N'أدخل من حرفين إلى 50 حرفًا'),
    ('Page.Bucket','SelectKind',N'请选择存储类型',N'Select a storage type',N'اختر نوع التخزين'),
    ('Page.Bucket','EnterDomain',N'请填写绑定域名',N'Enter the bound domain',N'أدخل النطاق المرتبط'),
    ('Page.Bucket','Example',N'例如 files.example.com',N'For example, files.example.com',N'مثال files.example.com'),
    ('Page.Bucket','Select',N'请选择存储桶',N'Select a bucket',N'اختر حاوية تخزين'),
    ('Page.FileArea','Title',N'文件夹',N'Folders',N'المجلدات'),
    ('Page.FileArea','Manage',N'文件夹管理',N'Manage folders',N'إدارة المجلدات'),
    ('Page.FileArea','Delete',N'删除文件夹',N'Delete folder',N'حذف المجلد'),
    ('Page.FileArea','Create',N'添加文件夹',N'Add folder',N'إضافة مجلد'),
    ('Page.FileArea','Edit',N'编辑文件夹',N'Edit folder',N'تعديل المجلد'),
    ('Page.FileArea','Search',N'存储桶、应用、区域、归属或备注',N'Bucket, application, area, owner or remarks',N'الحاوية أو التطبيق أو المنطقة أو المالك أو الملاحظات'),
    ('Page.FileArea','Required',N'请填写{label}',N'Enter {label}',N'أدخل {label}'),
    ('Page.FileArea','Bytes',N'{label}不能超过 {max} 个字节',N'{label} must not exceed {max} bytes',N'يجب ألا يتجاوز حجم {label} عدد {max} بايت'),
    ('Page.File','Area',N'区域',N'Area',N'المنطقة'),
    ('Page.File','Owner',N'归属',N'Owner',N'المالك'),
    ('Page.File','Sort',N'排序',N'Sort order',N'ترتيب العرض'),
    ('Page.File','Remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.File','Creator',N'创建人',N'Created by',N'أنشأه'),
    ('Page.File','Created',N'创建时间',N'Created at',N'وقت الإنشاء'),
    ('Page.File','Updater',N'更新人',N'Updated by',N'حدّثه'),
    ('Page.File','Updated',N'更新时间',N'Updated at',N'وقت التحديث'),
    ('Page.File','SortHint',N'数字越小越靠前',N'Lower numbers appear first',N'تظهر الأرقام الأصغر أولاً'),
    ('Page.File','Optional',N'选填',N'Optional',N'اختياري'),
    ('Page.File','Name',N'原文件名',N'Original file name',N'اسم الملف الأصلي'),
    ('Page.File','Size',N'大小',N'Size',N'الحجم'),
    ('Page.File','Title',N'文件列表',N'Files',N'الملفات'),
    ('Page.File','Manage',N'文件管理',N'Manage files',N'إدارة الملفات'),
    ('Page.File','Choose',N'请选择文件',N'Choose a file',N'اختر ملفًا'),
    ('Page.File','Uploaded',N'上传完成',N'Upload complete',N'اكتمل الرفع'),
    ('Page.File','Delete',N'删除文件',N'Delete file',N'حذف الملف'),
    ('Page.File','DeleteConfirm',N'删除「{name}」的存储内容，并标记记录为已删除。',N'Delete the stored contents of “{name}” and mark its record as deleted?',N'هل تريد حذف محتوى «{name}» المخزن ووضع علامة محذوف على سجله؟'),
    ('Page.File','Copied',N'已复制访问地址',N'Link copied',N'تم نسخ الرابط'),
    ('Page.File','CopyFailed',N'复制失败，请检查剪贴板权限',N'Could not copy the link. Check clipboard permissions.',N'تعذر نسخ الرابط. تحقق من أذونات الحافظة.'),
    ('Page.File','Search',N'文件名、应用、归属或存储桶',N'File name, application, owner or bucket',N'اسم الملف أو التطبيق أو المالك أو الحاوية'),
    ('Page.File','UploadFile',N'上传文件',N'Upload file',N'رفع ملف'),
    ('Page.File','Filter',N'筛选存储桶',N'Filter by bucket',N'تصفية حسب حاوية التخزين'),
    ('Page.File','Copy',N'复制地址',N'Copy link',N'نسخ الرابط'),
    ('Page.File','NoLink',N'暂无访问地址',N'No link available',N'لا يوجد رابط متاح'),
    ('Page.File','Upload',N'上传',N'Upload',N'رفع'),
    ('Page.File','OwnerKey',N'归属键',N'Owner key',N'مفتاح المالك'),
    ('Page.File','OwnerId',N'归属编号',N'Owner ID',N'معرّف المالك'),
    ('Page.File','Item',N'文件',N'File',N'الملف'),
    ('Page.File','DownloadFailed',N'下载失败',N'Download failed',N'تعذر التنزيل'),
    ('Page.File','ValidOwner',N'归属编号不能小于 1',N'Owner ID must be at least 1',N'يجب ألا يقل معرّف المالك عن 1'),
    ('Page.File','MaxChars',N'{label}不能超过 {max} 个字符',N'{label} must not exceed {max} characters',N'يجب ألا يتجاوز طول {label} عدد {max} حرفًا');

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
