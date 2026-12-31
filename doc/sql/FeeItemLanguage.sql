-- 在 LinkWinBase 执行，仅回填未关联的收支项目，保留原名称列。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME() <> N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin', @LockMode='Exclusive',
        @LockOwner='Transaction', @LockTimeout=10000;
    IF @lock<0 THROW 51001,'Language configuration busy',1;
    DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0),
        @creator int,@nick varchar(50),@now datetime=SYSUTCDATETIME();
    SELECT TOP 1 @creator=Id,@nick=NickName FROM dbo.tb_Auth_User WHERE IsAdmin=1 AND IsDeleted=0 ORDER BY Id;
    IF @app IS NULL OR @nick IS NULL THROW 51002,'Missing BZSS application or administrator',1;
    DECLARE @area int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaCode='Finis.FeeItem' AND IsDeleted=0);
    IF @area IS NULL
    BEGIN
        INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(@app,0,3,'Finis.FeeItem',N'收支项目',0,0,@creator,@nick,@now);
        SET @area=SCOPE_IDENTITY();
    END;
    IF NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea WHERE Id=@area AND AreaType=3)
        THROW 51003,'Finis.FeeItem must be a data module',1;

    DECLARE @todo TABLE(Id int PRIMARY KEY,SortIndex int,
        TextCode varchar(50),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250));
    INSERT @todo
    SELECT k.Id,k.SortIndex,CONCAT('Name.',k.Id),v.Zh,
        CASE WHEN v.Zh=N'DO费' AND (v.En IS NULL OR v.En=v.Zh) THEN N'Delivery Order Fee' ELSE v.En END,
        CASE WHEN v.Zh=N'DO费' AND (v.Ar IS NULL OR v.Ar=v.Zh OR v.Ar=v.En) THEN N'رسوم إذن التسليم' ELSE v.Ar END
    FROM LinkWinBzss.dbo.tb_Finis_FeeItem k WITH(UPDLOCK,HOLDLOCK)
    CROSS APPLY (VALUES (TRIM(k.NameCN),NULLIF(TRIM(k.NameEN),''),NULLIF(TRIM(k.NameAR),N''))) v(Zh,En,Ar)
    WHERE k.IsDeleted=0 AND k.NameLtId IS NULL;
    IF EXISTS(SELECT 1 FROM @todo WHERE NULLIF(Zh,N'') IS NULL) THROW 51008,'Missing Chinese name',1;
    IF EXISTS(SELECT 1 FROM @todo k JOIN dbo.tb_Basc_LangText t ON t.AreaId=@area AND t.TextCode=k.TextCode AND t.IsDeleted=0)
        THROW 51004,'Existing text code requires manual review',1;

    DECLARE @added TABLE(TextCode varchar(200) PRIMARY KEY,Id int);
    INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    OUTPUT inserted.TextCode,inserted.Id INTO @added
    SELECT @area,TextCode,CONCAT(N'收支项目 ',Id),Zh,SortIndex,0,@creator,@nick,@now FROM @todo;
    DECLARE @count int=(SELECT COUNT(*) FROM @todo);
    DECLARE @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0 AND IsActived=1),
            @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0 AND IsActived=1);
    IF @count>0 AND (@en IS NULL OR @ar IS NULL) THROW 51005,'Missing English or Arabic',1;
    INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT a.Id,v.LanguageId,v.Val,0,@creator,@nick,@now FROM @todo k JOIN @added a ON a.TextCode=k.TextCode
    CROSS APPLY (VALUES (@en,k.En),(@ar,k.Ar)) v(LanguageId,Val) WHERE v.Val IS NOT NULL;
    IF @@ROWCOUNT<>(SELECT COUNT(En)+COUNT(Ar) FROM @todo) THROW 51006,'Translation count mismatch',1;
    UPDATE k SET NameLtId=a.Id,UpdaterId=@creator,UpdaterNic=@nick,UpdateTime=@now
    FROM LinkWinBzss.dbo.tb_Finis_FeeItem k JOIN @todo t ON t.Id=k.Id JOIN @added a ON a.TextCode=t.TextCode
    WHERE k.IsDeleted=0 AND k.NameLtId IS NULL;
    IF @@ROWCOUNT<>@count THROW 51007,'Income and expense item count mismatch',1;
    COMMIT;
    SELECT @area AS AreaId,@count AS Linked;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
