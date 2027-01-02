-- 在 LinkWinBase 执行。补充检查文案及查询权限映射，保留现有译文和模块配置。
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
    INSERT @areas SELECT AreaCode,AreaName,Id FROM dbo.tb_Basc_LangArea
    WHERE AppsId=0 AND AreaCode='Page.LangItem' AND AreaType=1 AND IsDeleted=0;
    IF @@ROWCOUNT<>1 THROW 51003,'Expected Page.LangItem',1;

    DECLARE @view int=(SELECT CrudInfoId FROM dbo.tb_Auth_CrudItem WITH(UPDLOCK,HOLDLOCK)
        WHERE Method='GET' AND ApiPath='/api/basc/lang-item' AND IsDeleted=0);
    IF @view IS NULL THROW 51004,'Missing language query permission',1;
    DECLARE @path varchar(200)='/api/basc/lang-item/health';
    IF EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem WHERE Method='GET' AND ApiPath=@path AND IsDeleted=0 AND CrudInfoId<>@view)
        THROW 51005,'Conflicting language check permission',1;
    IF NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem WHERE Method='GET' AND ApiPath=@path AND IsDeleted=0)
        INSERT dbo.tb_Auth_CrudItem(CrudInfoId,ParentId,Method,[Action],ApiPath,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(@view,0,'GET','query',@path,0,@creator,@nick,@now);

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Page.LangItem','Health',N'数据检查',N'Data checks',N'فحص البيانات'),
    ('Page.LangItem','HealthHint',N'检查全部应用。疑似孤立和译文重复仅供核实，检查不会修改数据。',N'Checks all applications. Review possible orphans and repeated translations manually. No data is changed.',N'يشمل الفحص جميع التطبيقات. راجع الموارد غير المرتبطة والترجمات المكررة يدويًا. لن تتغير البيانات.'),
    ('Page.LangItem','Invalid',N'无效名称关联',N'Invalid name link',N'ارتباط اسم غير صالح'),
    ('Page.LangItem','Mismatch',N'中文副本不一致',N'Chinese copy mismatch',N'اختلاف النسخة الصينية'),
    ('Page.LangItem','Missing',N'缺失译文',N'Missing translation',N'ترجمة ناقصة'),
    ('Page.LangItem','Repeated',N'译文重复中文',N'Same as Chinese',N'مطابقة للنص الصيني'),
    ('Page.LangItem','ModuleIssue',N'模块异常',N'Invalid module',N'وحدة غير صالحة'),
    ('Page.LangItem','Duplicate',N'重复资源编码',N'Duplicate resource code',N'رمز مورد مكرر'),
    ('Page.LangItem','Orphan',N'疑似孤立资源',N'Possibly unreferenced',N'مورد غير مرتبط محتمل'),
    ('Page.LangItem','Kind',N'问题类型',N'Issue type',N'نوع المشكلة'),
    ('Page.LangItem','Target',N'目标语言',N'Target language',N'اللغة المستهدفة'),
    ('Page.LangItem','Actual',N'当前值',N'Current value',N'القيمة الحالية'),
    ('Page.LangItem','Source',N'业务表',N'Business table',N'جدول البيانات'),
    ('Page.LangItem','RecordId',N'记录 ID',N'Record ID',N'معرّف السجل'),
    ('Page.LangItem','HealthCount',N'共 {total} 项，筛选后 {count} 项',N'{count} of {total} issues',N'{count} من أصل {total} مشكلة'),
    ('Page.LangItem','Healthy',N'未发现异常',N'No issues found',N'لم يتم العثور على مشكلات'),
    ('Page.LangItem','NoMatches',N'无匹配结果',N'No matches',N'لا توجد نتائج مطابقة'),
    ('Page.LangItem','CheckAgain',N'重新检查',N'Run again',N'إعادة الفحص'),
    ('Page.LangItem','CheckFailed',N'检查未完成，请重试',N'Check incomplete. Try again.',N'لم يكتمل الفحص. حاول مجددًا.'),
    ('Page.LangItem','ExportResults',N'导出筛选结果',N'Export filtered results',N'تصدير النتائج المصفاة');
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
