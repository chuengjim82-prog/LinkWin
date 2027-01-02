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
    INSERT @areas(AreaCode,Title) VALUES ('Page.Codex',N'单据编码页面'),('Page.FeeItemX',N'业务收支定义页面');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,1,s.AreaCode,s.Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=0 AND a.AreaCode=s.AreaCode AND a.IsDeleted=0 AND a.AreaType=1) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected public frontend areas',1;

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Page.Codex','Title',N'单据编码',N'Document numbering',N'ترقيم المستندات'),
    ('Page.Codex','Manage',N'单据编码管理',N'Manage document numbering',N'إدارة ترقيم المستندات'),
    ('Page.Codex','code',N'编码',N'Code',N'الرمز'),
    ('Page.Codex','name',N'名称',N'Name',N'الاسم'),
    ('Page.Codex','prefix',N'前缀',N'Prefix',N'البادئة'),
    ('Page.Codex','datePart',N'日期格式',N'Date format',N'تنسيق التاريخ'),
    ('Page.Codex','numBreak',N'分隔符',N'Separator',N'الفاصل'),
    ('Page.Codex','numLength',N'值长度',N'Digit count',N'عدد الخانات'),
    ('Page.Codex','numStart',N'开始值',N'Start value',N'القيمة الأولى'),
    ('Page.Codex','numLast',N'最后值',N'Last value',N'آخر قيمة'),
    ('Page.Codex','dateLast',N'日期值',N'Date value',N'قيمة التاريخ'),
    ('Page.Codex','isActived',N'启用',N'Enabled',N'مفعّل'),
    ('Page.Codex','remark',N'备注',N'Remarks',N'ملاحظات'),
    ('Page.Codex','DateNone',N'无',N'None',N'بدون'),
    ('Page.Codex','DateY',N'4位年',N'Year (YYYY)',N'السنة (YYYY)'),
    ('Page.Codex','DateYM',N'4位年月',N'Year and month (YYMM)',N'السنة والشهر (YYMM)'),
    ('Page.Codex','DateM1',N'6位年月',N'Year and month (YYYYMM)',N'السنة والشهر (YYYYMM)'),
    ('Page.Codex','DateM2',N'2位月份',N'Month (MM)',N'الشهر (MM)'),
    ('Page.Codex','DateD1',N'6位年月日',N'Date (YYMMDD)',N'التاريخ (YYMMDD)'),
    ('Page.Codex','DateD2',N'8位年月日',N'Date (YYYYMMDD)',N'التاريخ (YYYYMMDD)'),
    ('Page.FeeItemX','Usage',N'用途',N'Usage',N'الاستخدام'),
    ('Page.FeeItemX','FeeStatus',N'费用状态',N'Fee status',N'حالة الرسوم'),
    ('Page.FeeItemX','Unavailable',N'不可用',N'Unavailable',N'غير متاح'),
    ('Page.FeeItemX','Added',N'已新增{count}项费用',N'Fees added: {count}',N'الرسوم المضافة: {count}'),
    ('Page.FeeItemX','SortRange',N'请输入 0 至 255 的整数',N'Enter an integer from 0 to 255',N'أدخل عددًا صحيحًا من 0 إلى 255');

    DECLARE @added int,@translated int;
    INSERT dbo.tb_Basc_LangItem(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT a.AreaId,s.Code,s.Code,s.Zh,0,0,@creator,@nick,@now FROM @seed s JOIN @areas a ON s.AreaCode=a.AreaCode
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangItem t WHERE t.AreaId=a.AreaId AND t.TextCode=s.Code AND t.IsDeleted=0);
    SET @added=@@ROWCOUNT;
    INSERT dbo.tb_Basc_LangText(LangItemId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT t.Id,v.LanguageId,v.Val,0,@creator,@nick,@now FROM @seed s JOIN @areas a ON s.AreaCode=a.AreaCode
    JOIN dbo.tb_Basc_LangItem t ON t.AreaId=a.AreaId AND t.TextCode=s.Code AND t.IsDeleted=0 AND t.DefaultVal=s.Zh
    CROSS APPLY (VALUES (@en,s.En),(@ar,s.Ar)) v(LanguageId,Val)
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText i WHERE i.LangItemId=t.Id AND i.LanguageId=v.LanguageId AND i.IsDeleted=0);
    SET @translated=@@ROWCOUNT;
    COMMIT;
    SELECT @added NewTexts,@translated NewTranslations;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
