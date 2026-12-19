-- 历史迁移脚本，仅供仍有 NameCN、NameEN、NameAR 且 NameLtId 可空的环境在 LinkWinBase 执行。已删列环境请跳过。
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
    DECLARE @area int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaCode='Basc.OptionItem' AND IsDeleted=0);
    IF @area IS NULL
    BEGIN
        INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(@app,0,3,'Basc.OptionItem',N'选项项目',0,0,@creator,@nick,@now);
        SET @area=SCOPE_IDENTITY();
    END;
    IF NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea WHERE Id=@area AND AreaType=3)
        THROW 51003,'Basc.OptionItem must be a data module',1;

    DECLARE @todo TABLE(Id int PRIMARY KEY,ItemCode varchar(100),SortIndex int,
        TextCode varchar(50),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250));
    INSERT @todo
    SELECT i.Id,i.ItemCode,i.SortIndex,CONCAT('Name.',i.Id),i.NameCN,
        COALESCE(NULLIF(LTRIM(RTRIM(i.NameEN)),''),v.En),
        COALESCE(NULLIF(LTRIM(RTRIM(i.NameAR)),N''),v.Ar)
    FROM LinkWinBzss.dbo.tb_Basc_OptionItem i WITH(UPDLOCK,HOLDLOCK)
    LEFT JOIN LinkWinBzss.dbo.tb_Basc_OptionKind k ON k.Id=i.KindId AND k.IsDeleted=0
    LEFT JOIN (VALUES
        ('SuppType','Shipping',N'船司',N'Shipping line',N'شركة الملاحة'),
        ('SuppType','Customs',N'海关',N'Customs',N'الجمارك'),
        ('SuppType','CustPort',N'清关口岸',N'Port of clearance',N'منفذ التخليص الجمركي'),
        ('SuppType','CustAgent',N'清关公司',N'Customs clearance company',N'شركة التخليص الجمركي'),
        ('SuppType','TransAgent',N'运输公司',N'Transport company',N'شركة النقل'),
        ('SuppType','PortOperator',N'港口运营商',N'Port operator',N'مشغل الميناء'),
        ('SuppType','Other',N'其他',N'Other',N'أخرى'),
        ('FeeUnit','Container',N'柜',N'Container',N'حاوية'),
        ('FeeUnit','Ticket',N'票',N'Shipment',N'شحنة'),
        ('FeeUnit','Tun',N'吨',N'Metric ton',N'طن متري')
    ) v(KindCode,ItemCode,Zh,En,Ar) ON v.KindCode=k.KindCode AND v.ItemCode=i.ItemCode AND v.Zh=i.NameCN
    WHERE i.IsDeleted=0 AND i.NameLtId IS NULL;
    IF EXISTS (SELECT 1 FROM @todo WHERE NULLIF(LTRIM(RTRIM(Zh)),N'') IS NULL)
        THROW 51008,'Missing Chinese name',1;
    IF EXISTS(SELECT 1 FROM @todo k JOIN dbo.tb_Basc_LangText t ON t.AreaId=@area AND t.TextCode=k.TextCode AND t.IsDeleted=0)
        THROW 51004,'Existing text code requires manual review',1;

    DECLARE @added TABLE(TextCode varchar(200) PRIMARY KEY,Id int);
    INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    OUTPUT inserted.TextCode,inserted.Id INTO @added
    SELECT @area,TextCode,ItemCode,Zh,SortIndex,0,@creator,@nick,@now FROM @todo;
    DECLARE @count int=(SELECT COUNT(*) FROM @todo);
    DECLARE @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0 AND IsActived=1),
            @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0 AND IsActived=1);
    IF @count>0 AND (@en IS NULL OR @ar IS NULL) THROW 51005,'Missing English or Arabic',1;
    INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT a.Id,v.LanguageId,v.Val,0,@creator,@nick,@now FROM @todo k JOIN @added a ON a.TextCode=k.TextCode
    CROSS APPLY (VALUES (@en,k.En),(@ar,k.Ar)) v(LanguageId,Val)
    WHERE v.Val IS NOT NULL;
    IF @@ROWCOUNT<>(SELECT COUNT(En)+COUNT(Ar) FROM @todo) THROW 51006,'Translation count mismatch',1;
    UPDATE k SET NameLtId=a.Id,UpdaterId=@creator,UpdaterNic=@nick,UpdateTime=@now
    FROM LinkWinBzss.dbo.tb_Basc_OptionItem k JOIN @todo t ON t.Id=k.Id JOIN @added a ON a.TextCode=t.TextCode
    WHERE k.IsDeleted=0 AND k.NameLtId IS NULL;
    IF @@ROWCOUNT<>@count THROW 51007,'Item count mismatch',1;
    IF EXISTS (
        SELECT 1 FROM @todo v
        JOIN LinkWinBzss.dbo.tb_Basc_OptionItem i ON i.Id=v.Id
        LEFT JOIN dbo.tb_Basc_LangText t ON t.Id=i.NameLtId AND t.AreaId=@area AND t.IsDeleted=0
        WHERE t.Id IS NULL OR t.DefaultVal<>v.Zh OR
            (v.En IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.tb_Basc_LangTextItem WHERE LangTextId=t.Id AND LanguageId=@en AND LangTextVal=v.En AND IsDeleted=0)) OR
            (v.Ar IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.tb_Basc_LangTextItem WHERE LangTextId=t.Id AND LanguageId=@ar AND LangTextVal=v.Ar AND IsDeleted=0)))
        THROW 51009,'Linked item verification failed',1;
    COMMIT;
    SELECT @area AS AreaId,@count AS Linked;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
