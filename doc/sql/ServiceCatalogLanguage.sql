-- LinkWinBzss，四张表已添加可空 int NameLtId。可重复执行，已关联的名称不覆盖。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME()<>N'LinkWinBzss' THROW 51000,'Expected LinkWinBzss',1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock=LinkWinBase.sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',
        @LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51001,'Language configuration busy',1;
    DECLARE @app int=(SELECT Id FROM LinkWinBase.dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0),
        @creator int,@nick varchar(50),@now datetime=SYSUTCDATETIME(),
        @en int=(SELECT Id FROM LinkWinBase.dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0 AND IsActived=1),
        @ar int=(SELECT Id FROM LinkWinBase.dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0 AND IsActived=1);
    SELECT TOP 1 @creator=Id,@nick=NickName FROM LinkWinBase.dbo.tb_Auth_User WHERE IsAdmin=1 AND IsDeleted=0 ORDER BY Id;
    IF @app IS NULL OR @nick IS NULL OR @en IS NULL OR @ar IS NULL THROW 51002,'Missing application, administrator or languages',1;
    DECLARE @areas TABLE(Code varchar(50) PRIMARY KEY, Title nvarchar(50), AreaId int);
    INSERT @areas(Code,Title) VALUES ('Base.Serv1Kind',N'业务类型'),
        ('Base.Serv2Type',N'业务子类'),
        ('Base.Serv3Name',N'产品服务'),
        ('Base.Serv4Item',N'基础服务');
    INSERT LinkWinBase.dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT @app,0,3,Code,Title,0,0,@creator,@nick,@now FROM @areas s
    WHERE NOT EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangArea a WHERE a.AppsId=@app AND a.IsDeleted=0 AND a.AreaCode=s.Code);
    UPDATE s SET AreaId=(SELECT Id FROM LinkWinBase.dbo.tb_Basc_LangArea a WHERE a.AppsId=@app AND a.IsDeleted=0 AND a.AreaCode=s.Code AND AreaType=3) FROM @areas s;
    IF EXISTS(SELECT 1 FROM @areas WHERE AreaId IS NULL) THROW 51003,'Expected data areas',1;

    DECLARE @todo TABLE(AreaCode varchar(50),Id int,Code varchar(50),SortIndex int,Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Id));
    INSERT @todo
    SELECT 'Base.Serv1Kind',Id,Code,ISNULL(SortIndex,0),TRIM(NameCn),NULLIF(TRIM(NameEn),''),NULLIF(TRIM(NameAR),N'')
    FROM dbo.tb_Base_Serv1Kind WITH(UPDLOCK,HOLDLOCK) WHERE NameLtId IS NULL AND IsDeleted=0
    UNION ALL
    SELECT 'Base.Serv2Type',Id,Code,ISNULL(SortIndex,0),TRIM(NameCn),NULLIF(TRIM(NameEn),''),NULLIF(TRIM(NameAR),N'')
    FROM dbo.tb_Base_Serv2Type WITH(UPDLOCK,HOLDLOCK) WHERE NameLtId IS NULL AND IsDeleted=0
    UNION ALL
    SELECT 'Base.Serv3Name',Id,Code,ISNULL(SortIndex,0),TRIM(NameCn),NULLIF(TRIM(NameEn),''),NULLIF(TRIM(NameAR),N'')
    FROM dbo.tb_Base_Serv3Name WITH(UPDLOCK,HOLDLOCK) WHERE NameLtId IS NULL AND IsDeleted=0
    UNION ALL
    SELECT 'Base.Serv4Item',Id,Code,ISNULL(SortIndex,0),TRIM(NameCn),NULLIF(TRIM(NameEn),''),NULLIF(TRIM(NameAR),N'')
    FROM dbo.tb_Base_Serv4Item WITH(UPDLOCK,HOLDLOCK) WHERE NameLtId IS NULL AND IsDeleted=0;
    UPDATE t SET Ar=COALESCE(t.Ar,v.Ar),
        En=CASE WHEN t.AreaCode='Base.Serv3Name' AND (t.En IS NULL OR t.En=t.Zh) THEN v.En ELSE t.En END
    FROM @todo t JOIN (VALUES
        (N'海运',NULL,N'الشحن البحري'),(N'空运',NULL,N'الشحن الجوي'),(N'陆运',NULL,N'الشحن البري'),
        (N'集装箱',NULL,N'حاوية'),(N'散装船',NULL,N'سفينة بضائع سائبة'),
        (N'清关',N'Customs Clearance',N'التخليص الجمركي'),(N'派送',N'Delivery',N'التوصيل'),
        (N'头程',NULL,N'النقل في المرحلة الأولى')) v(Zh,En,Ar) ON v.Zh=t.Zh;
    IF EXISTS(SELECT 1 FROM @todo WHERE NULLIF(Zh,N'') IS NULL OR En IS NULL OR Ar IS NULL)
        THROW 51004,'Review missing catalog translations',1;
    IF EXISTS(SELECT 1 FROM @todo f JOIN @areas a ON a.Code=f.AreaCode
        JOIN LinkWinBase.dbo.tb_Basc_LangText t ON t.AreaId=a.AreaId AND t.TextCode=CONCAT('Name.',f.Id) AND t.IsDeleted=0)
        THROW 51005,'Text code already exists',1;
    DECLARE @added TABLE(AreaId int,TextCode varchar(200),Id int,PRIMARY KEY(AreaId,TextCode));
    INSERT LinkWinBase.dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    OUTPUT inserted.AreaId,inserted.TextCode,inserted.Id INTO @added
    SELECT a.AreaId,CONCAT('Name.',f.Id),f.Code,f.Zh,f.SortIndex,0,@creator,@nick,@now FROM @todo f JOIN @areas a ON a.Code=f.AreaCode;
    INSERT LinkWinBase.dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT t.Id,v.LanguageId,v.Val,0,@creator,@nick,@now FROM @todo f JOIN @areas a ON a.Code=f.AreaCode
    JOIN @added t ON t.AreaId=a.AreaId AND t.TextCode=CONCAT('Name.',f.Id)
    CROSS APPLY (VALUES (@en,f.En),(@ar,f.Ar)) v(LanguageId,Val);
    IF @@ROWCOUNT<>2*(SELECT COUNT(*) FROM @todo) THROW 51006,'Translation count mismatch',1;
    UPDATE f SET NameLtId=t.Id,UpdaterId=@creator,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Base_Serv1Kind f JOIN @areas a ON a.Code='Base.Serv1Kind'
    JOIN @added t ON t.AreaId=a.AreaId AND t.TextCode=CONCAT('Name.',f.Id) WHERE f.NameLtId IS NULL AND f.IsDeleted=0;
    IF @@ROWCOUNT<>(SELECT COUNT(*) FROM @todo WHERE AreaCode='Base.Serv1Kind') THROW 51007,'Serv1Kind count mismatch',1;
    UPDATE f SET NameLtId=t.Id,UpdaterId=@creator,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Base_Serv2Type f JOIN @areas a ON a.Code='Base.Serv2Type'
    JOIN @added t ON t.AreaId=a.AreaId AND t.TextCode=CONCAT('Name.',f.Id) WHERE f.NameLtId IS NULL AND f.IsDeleted=0;
    IF @@ROWCOUNT<>(SELECT COUNT(*) FROM @todo WHERE AreaCode='Base.Serv2Type') THROW 51007,'Serv2Type count mismatch',1;
    UPDATE f SET NameLtId=t.Id,UpdaterId=@creator,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Base_Serv3Name f JOIN @areas a ON a.Code='Base.Serv3Name'
    JOIN @added t ON t.AreaId=a.AreaId AND t.TextCode=CONCAT('Name.',f.Id) WHERE f.NameLtId IS NULL AND f.IsDeleted=0;
    IF @@ROWCOUNT<>(SELECT COUNT(*) FROM @todo WHERE AreaCode='Base.Serv3Name') THROW 51007,'Serv3Name count mismatch',1;
    UPDATE f SET NameLtId=t.Id,UpdaterId=@creator,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Base_Serv4Item f JOIN @areas a ON a.Code='Base.Serv4Item'
    JOIN @added t ON t.AreaId=a.AreaId AND t.TextCode=CONCAT('Name.',f.Id) WHERE f.NameLtId IS NULL AND f.IsDeleted=0;
    IF @@ROWCOUNT<>(SELECT COUNT(*) FROM @todo WHERE AreaCode='Base.Serv4Item') THROW 51007,'Serv4Item count mismatch',1;
    COMMIT;
    SELECT COUNT(*) Linked FROM @added;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
