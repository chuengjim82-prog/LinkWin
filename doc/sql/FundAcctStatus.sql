-- LinkWinBase，FMIS 账户状态定义。已存在的业务选项与名称不覆盖。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME() <> N'LinkWinBase' THROW 51000, 'Expected LinkWinBase', 1;
BEGIN TRY
BEGIN TRANSACTION;
DECLARE @lock int;
EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',
    @LockOwner='Transaction',@LockTimeout=10000;
IF @lock<0 THROW 51004, 'Language configuration busy', 1;
DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='FMIS' AND IsDeleted=0),
    @kindArea int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaType=3 AND AreaCode='Basc.OptionKind' AND IsDeleted=0),
    @itemArea int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaType=3 AND AreaCode='Basc.OptionItem' AND IsDeleted=0),
    @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0),
    @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0),
    @now datetime=GETUTCDATE();
IF @app IS NULL OR @kindArea IS NULL OR @itemArea IS NULL OR @en IS NULL OR @ar IS NULL
    THROW 51001, 'Missing FMIS, option areas or languages', 1;
DECLARE @seed TABLE (Kind varchar(100),Code varchar(10),Seq int,Zh nvarchar(100),En nvarchar(100),Ar nvarchar(100));
INSERT @seed VALUES
('FundAcctStatus',NULL,3,N'账户状态定义',N'Account status definitions',N'تعريف حالات الحساب'),
('FundAcctStatus','0',0,N'未启用',N'Not activated',N'غير مفعّل'),
('FundAcctStatus','1',1,N'正常',N'Active',N'نشط'),
('FundAcctStatus','2',2,N'冻结',N'Frozen',N'مجمّد'),
('FundAcctStatus','3',3,N'停用',N'Disabled',N'معطّل'),
('FundAcctStatus','4',4,N'销户',N'Closed',N'مغلق');
DECLARE @kind varchar(100),@code varchar(10),@seq int,@zh nvarchar(100),@eng nvarchar(100),
        @arab nvarchar(100),@kid int,@lt int,@area int,@key varchar(200);
DECLARE seeds CURSOR LOCAL FAST_FORWARD FOR SELECT * FROM @seed ORDER BY Kind,Code;
OPEN seeds;
FETCH NEXT FROM seeds INTO @kind,@code,@seq,@zh,@eng,@arab;
WHILE @@FETCH_STATUS=0
BEGIN
    SET @kid=(SELECT Id FROM dbo.tb_Basc_OptionKind WITH(UPDLOCK,HOLDLOCK)
              WHERE KindCode=@kind AND AppsId=@app AND IsDeleted=0);
    SET @lt=CASE WHEN @code IS NULL THEN (SELECT NameLtId FROM dbo.tb_Basc_OptionKind WHERE Id=@kid)
        ELSE (SELECT NameLtId FROM dbo.tb_Basc_OptionItem WITH(UPDLOCK,HOLDLOCK)
            WHERE KindId=@kid AND ItemCode=@code AND IsDeleted=0) END;
    IF @lt IS NULL
    BEGIN
        SET @area=IIF(@code IS NULL,@kindArea,@itemArea);
        SET @key=@kind+ISNULL('.'+@code,'');
        IF EXISTS(SELECT 1 FROM dbo.tb_Basc_LangItem WITH(UPDLOCK,HOLDLOCK)
            WHERE AreaId=@area AND TextCode=@key AND IsDeleted=0)
            THROW 51002, 'Option language key already in use', 1;
        INSERT dbo.tb_Basc_LangItem(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@area,@key,ISNULL(@code,@kind),@zh,@seq,0,0,'system',@now);
        SET @lt=SCOPE_IDENTITY();
        INSERT dbo.tb_Basc_LangText(LangItemId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@lt,@en,@eng,0,0,'system',@now),(@lt,@ar,@arab,0,0,'system',@now);
        IF @code IS NULL
            INSERT dbo.tb_Basc_OptionKind(AppsId,KindCode,NameLtId,NameLtCn,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
                VALUES(@app,@kind,@lt,@zh,@seq,0,0,'system',@now);
        ELSE
            INSERT dbo.tb_Basc_OptionItem(KindId,ItemCode,NameLtId,NameLtCn,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
                VALUES(@kid,@code,@lt,@zh,@seq,0,0,'system',@now);
    END;
    FETCH NEXT FROM seeds INTO @kind,@code,@seq,@zh,@eng,@arab;
END;
CLOSE seeds;
DEALLOCATE seeds;
IF (SELECT COUNT(*) FROM @seed s
    JOIN dbo.tb_Basc_OptionKind k ON k.AppsId=@app AND k.KindCode=s.Kind AND k.IsDeleted=0
    LEFT JOIN dbo.tb_Basc_OptionItem i ON i.KindId=k.Id AND i.ItemCode=s.Code AND i.IsDeleted=0
    JOIN dbo.tb_Basc_LangItem t ON t.Id=IIF(s.Code IS NULL,k.NameLtId,i.NameLtId) AND t.IsDeleted=0
    WHERE t.AreaId=IIF(s.Code IS NULL,@kindArea,@itemArea) AND t.DefaultVal=s.Zh
      AND t.TextCode=s.Kind+ISNULL('.'+s.Code,'')
      AND t.DefaultVal=IIF(s.Code IS NULL,k.NameLtCn,i.NameLtCn)
      AND (SELECT COUNT(DISTINCT LanguageId) FROM dbo.tb_Basc_LangText
           WHERE LangItemId=t.Id AND LanguageId IN (@en,@ar) AND IsDeleted=0 AND LangTextVal<>N'')=2)<>6
    THROW 51003, 'Incomplete FMIS account statuses or translations', 1;
COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
