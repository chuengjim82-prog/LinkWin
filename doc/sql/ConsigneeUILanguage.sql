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
    INSERT @areas(AreaCode,Title) VALUES ('Page.Consignee',N'提单收件人');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,1,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public frontend areas',1;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Page.Consignee','Title',N'提单收件人',N'Consignee',N'المرسل إليه'),
    ('Page.Consignee','Manage',N'提单收件人管理',N'Manage consignees',N'إدارة المرسل إليهم'),
    ('Page.Consignee','Name',N'名称',N'Name',N'الاسم'),
    ('Page.Consignee','code',N'编码',N'Code',N'الرمز'),
    ('Page.Consignee','nameEn',N'英文名称',N'English name',N'الاسم بالإنجليزية'),
    ('Page.Consignee','nameLc',N'本地名称',N'Local name',N'الاسم المحلي'),
    ('Page.Consignee','countryId',N'国家',N'Country',N'الدولة'),
    ('Page.Consignee','custRegNo',N'CR登记号',N'CR number',N'رقم السجل التجاري'),
    ('Page.Consignee','custVatNo',N'VAT登记号',N'VAT number',N'الرقم الضريبي'),
    ('Page.Consignee','contact',N'联系人',N'Contact person',N'جهة الاتصال'),
    ('Page.Consignee','phone',N'电话',N'Phone',N'الهاتف'),
    ('Page.Consignee','address',N'地址',N'Address',N'العنوان'),
    ('Page.Consignee','isActived',N'启用',N'Enabled',N'مفعّل'),
    ('Page.Consignee','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.Consignee','RelatedFiles',N'相关文件',N'Related files',N'الملفات ذات الصلة'),
    ('Page.Consignee','ConsigneeCR',N'商业登记证',N'Commercial registration',N'السجل التجاري'),
    ('Page.Consignee','VATCertificate',N'增值税登记证',N'VAT certificate',N'شهادة ضريبة القيمة المضافة'),
    ('Page.Consignee','NationalAddress',N'国家地址证明',N'National address',N'العنوان الوطني'),
    ('Page.Consignee','ConsigneeLOA',N'收件人授权函',N'Letter of authorization',N'خطاب التفويض'),
    ('Page.Consignee','File',N'文件',N'File',N'ملف'),
    ('Page.Consignee','UploadFile',N'上传{name}',N'Upload {name}',N'رفع {name}'),
    ('Page.Consignee','ReplaceFile',N'替换{name}',N'Replace {name}',N'استبدال {name}'),
    ('Page.Consignee','OpenFile',N'打开{name}',N'Open {name}',N'فتح {name}'),
    ('Page.Consignee','DeleteFile',N'删除{name}',N'Delete {name}',N'حذف {name}'),
    ('Page.Consignee','ConfirmDeleteFile',N'确定删除{name}吗？',N'Delete {name}?',N'هل تريد حذف {name}؟'),
    ('Page.Consignee','Opening',N'正在打开文件',N'Opening file…',N'جارٍ فتح الملف'),
    ('Page.Consignee','OpenFailed',N'无法打开文件',N'Could not open file',N'تعذر فتح الملف'),
    ('Page.Consignee','CleanupFailed',N'新文件已保存，旧文件未能删除',N'New file saved. Could not delete the old file.',N'تم حفظ الملف الجديد وتعذر حذف الملف السابق.'),
    ('Page.Consignee','UploadTitle',N'文件上传确认',N'Confirm upload',N'تأكيد رفع الملف'),
    ('Page.Consignee','StartUpload',N'开始上传',N'Start upload',N'بدء الرفع'),
    ('Page.Consignee','Size',N'大小',N'Size',N'الحجم'),
    ('Page.Consignee','ChooseFile',N'拖拽文件到此处或点击选择文件',N'Drop a file here or click to select one',N'اسحب الملف إلى هنا أو انقر لاختياره'),
    ('Page.Consignee','Formats',N'支持',N'Supported formats',N'الصيغ المدعومة'),
    ('Page.Consignee','Normal',N'普通上传（适合 2MB 以内）',N'Standard upload (up to 2 MB recommended)',N'رفع عادي (مناسب حتى 2 ميغابايت)'),
    ('Page.Consignee','Chunked',N'分片上传（适合较大文件）',N'Chunked upload (for larger files)',N'رفع مجزأ (للملفات الكبيرة)'),
    ('Page.Consignee','ChunkSize',N'分片大小 (KB)',N'Chunk size (KB)',N'حجم الجزء (كيلوبايت)'),
    ('Page.Consignee','ChunkCount',N'约 {count} 片',N'About {count} chunks',N'عدد الأجزاء التقريبي {count}'),
    ('Page.Consignee','NoBucket',N'没有可用的存储桶',N'No storage bucket available',N'لا توجد حاوية تخزين متاحة'),
    ('Page.Consignee','Expired',N'登录已失效',N'Session expired',N'انتهت صلاحية الجلسة');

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
