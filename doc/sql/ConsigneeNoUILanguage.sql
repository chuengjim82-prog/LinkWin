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
    INSERT @areas(AreaCode,Title) VALUES ('Page.ConsigneeNo',N'清关授权码');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,1,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public frontend areas',1;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Page.ConsigneeNo','Title',N'清关授权码',N'Customs authorization code',N'رمز التفويض الجمركي'),
    ('Page.ConsigneeNo','Manage',N'清关授权码管理',N'Manage customs authorization codes',N'إدارة رموز التفويض الجمركي'),
    ('Page.ConsigneeNo','Consignee',N'提单收件人',N'Consignee',N'المرسل إليه'),
    ('Page.ConsigneeNo','CustPort',N'清关口岸',N'Customs port',N'المنفذ الجمركي'),
    ('Page.ConsigneeNo','AuthzNo',N'授权码',N'Authorization code',N'رمز التفويض'),
    ('Page.ConsigneeNo','AuthzType',N'授权类型',N'Authorization type',N'نوع التفويض'),
    ('Page.ConsigneeNo','AuthzExp',N'有效次数',N'Usage limit',N'عدد مرات الاستخدام'),
    ('Page.ConsigneeNo','BegDate',N'起始日期',N'Start date',N'تاريخ البدء'),
    ('Page.ConsigneeNo','ValidUntil',N'有效期至',N'Valid until',N'ساري حتى'),
    ('Page.ConsigneeNo','ValidPeriod',N'有效期',N'Validity period',N'فترة الصلاحية'),
    ('Page.ConsigneeNo','To',N'至',N'to',N'إلى'),
    ('Page.ConsigneeNo','Remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.ConsigneeNo','Letter',N'授权函',N'Authorization letter',N'خطاب التفويض'),
    ('Page.ConsigneeNo','UploadLetter',N'上传授权函',N'Upload authorization letter',N'رفع خطاب التفويض'),
    ('Page.ConsigneeNo','OpenLetter',N'打开授权函',N'Open authorization letter',N'فتح خطاب التفويض'),
    ('Page.ConsigneeNo','ReplaceLetter',N'替换授权函',N'Replace authorization letter',N'استبدال خطاب التفويض'),
    ('Page.ConsigneeNo','DeleteLetter',N'删除授权函',N'Delete authorization letter',N'حذف خطاب التفويض'),
    ('Page.ConsigneeNo','ConfirmDeleteLetter',N'删除授权函？',N'Delete this authorization letter?',N'هل تريد حذف خطاب التفويض؟'),
    ('Page.ConsigneeNo','OptionsFailed',N'选项加载失败',N'Could not load options',N'تعذر تحميل الخيارات');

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
