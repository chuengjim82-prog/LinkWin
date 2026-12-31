-- LinkWinBase。先执行本脚本，再部署新版 Base 和管理前端，最后执行 AppsMenuLanguageFinalize.sql。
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
    INSERT #areas(Code,Title) VALUES ('Auth.AppsMenu',N'菜单名称');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT @app,0,3,Code,Title,0,0,@creator,@nick,@now FROM #areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=@app AND a.IsDeleted=0 AND a.AreaCode=s.Code);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=@app AND a.IsDeleted=0 AND a.AreaCode=s.Code AND AreaType=3) FROM #areas s;
    IF EXISTS(SELECT 1 FROM #areas WHERE AreaId IS NULL) THROW 51003,'Expected data areas',1;

    IF COL_LENGTH('dbo.tb_Auth_AppsMenu','NameLtId') IS NULL
        ALTER TABLE dbo.tb_Auth_AppsMenu ADD NameLtId int NULL;
    DECLARE @area int=(SELECT AreaId FROM #areas);
    CREATE TABLE #pending(Id int PRIMARY KEY, AppsId int, Code nvarchar(100), Zh nvarchar(250), SortIndex int, Deleted bit, SourceId int);
    IF COL_LENGTH('dbo.tb_Auth_AppsMenu','MenuName') IS NOT NULL
        EXEC(N'INSERT #pending(Id,AppsId,Code,Zh,SortIndex,Deleted)
            SELECT Id,AppsId,MenuCode,MenuName,ISNULL(SortIndex,0),IsDeleted FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
            WHERE NameLtId IS NULL');
    UPDATE #pending SET Zh=N'业务收支定义' WHERE Code='bzss.fee-item-x' AND Zh=N'业务收支项目' AND Deleted=0;
    UPDATE p SET SourceId=src.Id FROM #pending p OUTER APPLY (
        SELECT TOP 1 t.Id FROM dbo.tb_Basc_LangArea a JOIN dbo.tb_Basc_LangText t ON t.AreaId=a.Id
        WHERE a.AreaCode='Common.Menu' AND a.AreaType=1 AND a.IsDeleted=0 AND t.IsDeleted=0
          AND a.AppsId IN (0,p.AppsId) AND t.TextCode=p.Code AND t.DefaultVal=p.Zh
        ORDER BY a.AppsId DESC,t.Id
    ) src;
    CREATE TABLE #translations(MenuId int,LanguageId int,Val nvarchar(max),PRIMARY KEY(MenuId,LanguageId));
    INSERT #translations SELECT p.Id,i.LanguageId,i.LangTextVal FROM #pending p
        JOIN dbo.tb_Basc_LangTextItem i ON i.LangTextId=p.SourceId AND i.IsDeleted=0
        WHERE LEN(i.LangTextVal)>0;
    INSERT #translations SELECT p.Id,v.LanguageId,v.Val FROM #pending p
        CROSS APPLY (VALUES (@en,N'Business Income and Expense Definitions'),(@ar,N'تعريفات الإيرادات والمصروفات التشغيلية')) v(LanguageId,Val)
        WHERE p.Code='bzss.fee-item-x' AND p.Zh=N'业务收支定义'
        AND NOT EXISTS(SELECT 1 FROM #translations x WHERE x.MenuId=p.Id AND x.LanguageId=v.LanguageId);
    IF EXISTS(SELECT 1 FROM #pending p WHERE NULLIF(TRIM(p.Zh),'') IS NULL OR
        (p.Deleted=0 AND (SELECT COUNT(*) FROM #translations i WHERE i.MenuId=p.Id AND i.LanguageId IN (@en,@ar))<>2))
        THROW 51004,'Review menu translations',1;
    IF EXISTS(SELECT 1 FROM #pending p JOIN dbo.tb_Basc_LangText t ON t.AreaId=@area AND t.TextCode=CONCAT('Name.',p.Id) AND t.IsDeleted=0)
        THROW 51005,'Menu name already exists',1;
    CREATE TABLE #added(TextCode varchar(200) PRIMARY KEY,Id int);
    INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    OUTPUT inserted.TextCode,inserted.Id INTO #added
    SELECT @area,CONCAT('Name.',Id),Code,Zh,SortIndex,Deleted,@creator,@nick,@now FROM #pending;
    INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT t.Id,v.LanguageId,v.Val,p.Deleted,@creator,@nick,@now FROM #pending p JOIN #added t ON t.TextCode=CONCAT('Name.',p.Id)
    JOIN #translations v ON v.MenuId=p.Id;
    EXEC(N'UPDATE a SET NameLtId=t.Id FROM dbo.tb_Auth_AppsMenu a JOIN #added t ON t.TextCode=CONCAT(''Name.'',a.Id)
        WHERE a.NameLtId IS NULL;
        IF EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsMenu WHERE NameLtId IS NULL) THROW 51006,''Missing name'',1;');
    SELECT COUNT(*) AS Added FROM #added;
    DROP TABLE #translations,#pending,#added,#areas;
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
