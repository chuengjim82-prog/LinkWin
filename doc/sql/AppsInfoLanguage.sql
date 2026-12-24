-- LinkWinBase。先执行本脚本，再部署新版 Base 和管理前端，最后执行 AppsInfoLanguageFinalize.sql。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock=LinkWinBase.sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',
        @LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51001,'Language configuration busy',1;
    DECLARE @app int=0,
        @creator int,@nick varchar(50),@now datetime=SYSUTCDATETIME(),
        @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0 AND IsActived=1),
        @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0 AND IsActived=1);
    SELECT TOP 1 @creator=Id,@nick=NickName FROM dbo.tb_Auth_User WHERE IsAdmin=1 AND IsDeleted=0 ORDER BY Id;
    IF @app IS NULL OR @nick IS NULL OR @en IS NULL OR @ar IS NULL THROW 51002,'Missing application, administrator or languages',1;
    CREATE TABLE #areas(Code varchar(50) PRIMARY KEY, Title nvarchar(50), AreaId int);
    INSERT #areas(Code,Title) VALUES ('Auth.AppsInfo',N'应用名称');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT @app,0,3,Code,Title,0,0,@creator,@nick,@now FROM #areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=@app AND a.IsDeleted=0 AND a.AreaCode=s.Code);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=@app AND a.IsDeleted=0 AND a.AreaCode=s.Code AND AreaType=3) FROM #areas s;
    IF EXISTS(SELECT 1 FROM #areas WHERE AreaId IS NULL) THROW 51003,'Expected data areas',1;

    IF COL_LENGTH('dbo.tb_Auth_AppsInfo','NameLtId') IS NULL
        ALTER TABLE dbo.tb_Auth_AppsInfo ADD NameLtId int NULL;
    DECLARE @area int=(SELECT AreaId FROM #areas);
    CREATE TABLE #pending(Id int PRIMARY KEY, Code nvarchar(50), Zh nvarchar(200), SortIndex int, En nvarchar(200), Ar nvarchar(200));
    IF COL_LENGTH('dbo.tb_Auth_AppsInfo','AppsName') IS NOT NULL
        EXEC(N'INSERT #pending(Id,Code,Zh,SortIndex)
            SELECT Id,AppsCode,AppsName,ISNULL(SortIndex,0) FROM dbo.tb_Auth_AppsInfo WITH(UPDLOCK,HOLDLOCK)
            WHERE NameLtId IS NULL');
    UPDATE p SET En=v.En,Ar=v.Ar FROM #pending p JOIN (VALUES
        ('BASE',N'管理后台',N'Administration',N'لوحة الإدارة'),
        ('BZSS',N'业务系统',N'Business System',N'نظام الأعمال'),
        ('FINS',N'财务系统',N'Finance System',N'النظام المالي')
    ) v(Code,Zh,En,Ar) ON v.Code=p.Code AND v.Zh=p.Zh;
    IF EXISTS(SELECT 1 FROM #pending WHERE En IS NULL OR Ar IS NULL) THROW 51004,'Review application names',1;
    IF EXISTS(SELECT 1 FROM #pending p JOIN dbo.tb_Basc_LangText t ON t.AreaId=@area AND t.TextCode=CONCAT('Name.',p.Id) AND t.IsDeleted=0)
        THROW 51005,'Application name already exists',1;
    CREATE TABLE #added(TextCode varchar(200) PRIMARY KEY,Id int);
    INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    OUTPUT inserted.TextCode,inserted.Id INTO #added
    SELECT @area,CONCAT('Name.',Id),Code,Zh,SortIndex,0,@creator,@nick,@now FROM #pending;
    INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT t.Id,v.LanguageId,v.Val,0,@creator,@nick,@now FROM #pending p JOIN #added t ON t.TextCode=CONCAT('Name.',p.Id)
    CROSS APPLY (VALUES (@en,p.En),(@ar,p.Ar)) v(LanguageId,Val);
    EXEC(N'UPDATE a SET NameLtId=t.Id FROM dbo.tb_Auth_AppsInfo a JOIN #added t ON t.TextCode=CONCAT(''Name.'',a.Id)
        WHERE a.NameLtId IS NULL;
        IF EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsInfo WHERE NameLtId IS NULL) THROW 51006,''Missing name'',1;');
    SELECT COUNT(*) AS Added FROM #added;
    DROP TABLE #pending,#added,#areas;
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
