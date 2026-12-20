-- LinkWinBase，保留旧名称列。可重复执行，已关联的名称不覆盖。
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
    INSERT #areas(Code,Title) VALUES ('Base.Country',N'国家'),('Base.City',N'城市'),('Base.Currency',N'币种');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT @app,0,3,Code,Title,0,0,@creator,@nick,@now FROM #areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=@app AND a.IsDeleted=0 AND a.AreaCode=s.Code);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=@app AND a.IsDeleted=0 AND a.AreaCode=s.Code AND AreaType=3) FROM #areas s;
    IF EXISTS(SELECT 1 FROM #areas WHERE AreaId IS NULL) THROW 51003,'Expected data areas',1;

    IF COL_LENGTH('dbo.tb_Base_Country','NameLtId') IS NULL ALTER TABLE dbo.tb_Base_Country ADD NameLtId int NULL;
    IF COL_LENGTH('dbo.tb_Base_City','NameLtId') IS NULL ALTER TABLE dbo.tb_Base_City ADD NameLtId int NULL;
    IF COL_LENGTH('dbo.tb_Base_Currency','NameLtId') IS NULL ALTER TABLE dbo.tb_Base_Currency ADD NameLtId int NULL;
    -- 新列添加后重新编译回填语句。
    EXEC sys.sp_executesql N'
    DECLARE @todo TABLE(AreaCode varchar(50),Id int,Code varchar(50),SortIndex int,Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Id));
    INSERT @todo
    SELECT ''Base.Country'',Id,Code2,0,TRIM(CnName),NULLIF(TRIM(EnName),''''),
        CASE TRIM(CnName) WHEN N''中国'' THEN N''الصين'' WHEN N''沙特'' THEN N''السعودية'' END
    FROM dbo.tb_Base_Country WITH(UPDLOCK,HOLDLOCK) WHERE NameLtId IS NULL AND IsDeleted=0
    UNION ALL
    SELECT ''Base.City'',Id,CONCAT(''City.'',Id),0,TRIM(NameLc),NULLIF(TRIM(NameEn),''''),
        CASE TRIM(NameLc) WHEN N''深圳'' THEN N''شنتشن'' END
    FROM dbo.tb_Base_City WITH(UPDLOCK,HOLDLOCK) WHERE NameLtId IS NULL AND IsDeleted=0
    UNION ALL
    SELECT ''Base.Currency'',Id,Code,0,TRIM(Name),
        CASE TRIM(Name) WHEN N''人民币'' THEN N''Chinese Yuan'' END,
        CASE TRIM(Name) WHEN N''人民币'' THEN N''اليوان الصيني'' END
    FROM dbo.tb_Base_Currency WITH(UPDLOCK,HOLDLOCK) WHERE NameLtId IS NULL AND IsDeleted=0;
    IF EXISTS(SELECT 1 FROM @todo WHERE NULLIF(Zh,N'''') IS NULL OR En IS NULL OR Ar IS NULL)
        THROW 51004,''Review missing reference translations'',1;
    IF EXISTS(SELECT 1 FROM @todo f JOIN #areas a ON a.Code=f.AreaCode
        JOIN dbo.tb_Basc_LangText t ON t.AreaId=a.AreaId AND t.TextCode=CONCAT(''Name.'',f.Id) AND t.IsDeleted=0)
        THROW 51005,''Text code already exists'',1;
    DECLARE @added TABLE(AreaId int,TextCode varchar(200),Id int,PRIMARY KEY(AreaId,TextCode));
    INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    OUTPUT inserted.AreaId,inserted.TextCode,inserted.Id INTO @added
    SELECT a.AreaId,CONCAT(''Name.'',f.Id),f.Code,f.Zh,f.SortIndex,0,@creator,@nick,@now FROM @todo f JOIN #areas a ON a.Code=f.AreaCode;
    INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT t.Id,v.LanguageId,v.Val,0,@creator,@nick,@now FROM @todo f JOIN #areas a ON a.Code=f.AreaCode
    JOIN @added t ON t.AreaId=a.AreaId AND t.TextCode=CONCAT(''Name.'',f.Id)
    CROSS APPLY (VALUES (@en,f.En),(@ar,f.Ar)) v(LanguageId,Val);
    IF @@ROWCOUNT<>2*(SELECT COUNT(*) FROM @todo) THROW 51006,''Translation count mismatch'',1;
    UPDATE f SET NameLtId=t.Id,UpdaterId=@creator,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Base_Country f JOIN #areas a ON a.Code=''Base.Country''
    JOIN @added t ON t.AreaId=a.AreaId AND t.TextCode=CONCAT(''Name.'',f.Id) WHERE f.NameLtId IS NULL AND f.IsDeleted=0;
    IF @@ROWCOUNT<>(SELECT COUNT(*) FROM @todo WHERE AreaCode=''Base.Country'') THROW 51007,''Country count mismatch'',1;
    UPDATE f SET NameLtId=t.Id,UpdaterId=@creator,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Base_City f JOIN #areas a ON a.Code=''Base.City''
    JOIN @added t ON t.AreaId=a.AreaId AND t.TextCode=CONCAT(''Name.'',f.Id) WHERE f.NameLtId IS NULL AND f.IsDeleted=0;
    IF @@ROWCOUNT<>(SELECT COUNT(*) FROM @todo WHERE AreaCode=''Base.City'') THROW 51007,''City count mismatch'',1;
    UPDATE f SET NameLtId=t.Id,UpdaterId=@creator,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Base_Currency f JOIN #areas a ON a.Code=''Base.Currency''
    JOIN @added t ON t.AreaId=a.AreaId AND t.TextCode=CONCAT(''Name.'',f.Id) WHERE f.NameLtId IS NULL AND f.IsDeleted=0;
    IF @@ROWCOUNT<>(SELECT COUNT(*) FROM @todo WHERE AreaCode=''Base.Currency'') THROW 51007,''Currency count mismatch'',1;
    SELECT COUNT(*) Linked FROM @added;',
        N'@creator int,@nick varchar(50),@now datetime,@en int,@ar int',@creator,@nick,@now,@en,@ar;
    DROP TABLE #areas;
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
