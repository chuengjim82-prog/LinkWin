-- LinkWinBase，公共消息类型和优先级。已存在的业务选项与名称不覆盖。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME() <> N'LinkWinBase' THROW 51000, 'Expected LinkWinBase', 1;
BEGIN TRANSACTION;
DECLARE @app int=0,
    @kindArea int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaCode='Basc.OptionKind' AND IsDeleted=0),
    @itemArea int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaCode='Basc.OptionItem' AND IsDeleted=0),
    @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0),
    @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0),
    @now datetime=GETUTCDATE();
IF @app IS NULL OR @kindArea IS NULL OR @itemArea IS NULL OR @en IS NULL OR @ar IS NULL
    THROW 51001, 'Missing BASE, option areas or languages', 1;

DECLARE @seed TABLE (Kind varchar(100),Code varchar(10),Seq int,Zh nvarchar(100),En nvarchar(100),Ar nvarchar(100));
INSERT @seed VALUES
('MsgType',NULL,10,N'消息类型',N'Message type',N'نوع الرسالة'),
('MsgType','1',1,N'系统',N'System',N'النظام'),
('MsgType','2',2,N'业务',N'Business',N'الأعمال'),
('MsgType','3',3,N'待办',N'To-do',N'المهام'),
('MsgType','4',4,N'预警',N'Alert',N'تنبيه'),
('MsgType','5',5,N'公告',N'Announcement',N'إعلان'),
('MsgPriority',NULL,11,N'消息优先级',N'Message priority',N'أولوية الرسالة'),
('MsgPriority','1',1,N'普通',N'Normal',N'عادية'),
('MsgPriority','2',2,N'重要',N'Important',N'مهمة'),
('MsgPriority','3',3,N'紧急',N'Urgent',N'عاجلة');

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
    WHERE t.DefaultVal=IIF(s.Code IS NULL,k.NameLtCn,i.NameLtCn)
      AND (SELECT COUNT(DISTINCT LanguageId) FROM dbo.tb_Basc_LangText
           WHERE LangItemId=t.Id AND LanguageId IN (@en,@ar) AND IsDeleted=0 AND LangTextVal<>N'')=2)<>10
    THROW 51003, 'Incomplete message options or translations', 1;
COMMIT TRANSACTION;
