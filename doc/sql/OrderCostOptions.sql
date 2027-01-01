-- LinkWinBase，订单费用选项。已存在的业务选项与名称不覆盖。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME() <> N'LinkWinBase' THROW 51000, 'Expected LinkWinBase', 1;
BEGIN TRANSACTION;
DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0),
    @kindArea int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaCode='Basc.OptionKind' AND IsDeleted=0),
    @itemArea int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaCode='Basc.OptionItem' AND IsDeleted=0),
    @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0),
    @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0),
    @now datetime=GETUTCDATE();
IF @app IS NULL OR @kindArea IS NULL OR @itemArea IS NULL OR @en IS NULL OR @ar IS NULL
    THROW 51001, 'Missing BZSS, option areas or languages', 1;

DECLARE @seed TABLE (Kind varchar(100),Code varchar(10),Seq int,Zh nvarchar(100),En nvarchar(100),Ar nvarchar(100));
INSERT @seed VALUES
('OrderObjType',NULL,7,N'订单对象类型',N'Order object type',N'نوع كيان الطلب'),
('OrderObjType','1',1,N'提单',N'Bill of lading',N'بوليصة الشحن'),
('OrderObjType','2',2,N'货柜',N'Container',N'حاوية'),
('OrderCostStatus',NULL,8,N'订单费用状态',N'Order fee status',N'حالة رسوم الطلب'),
('OrderCostStatus','0',1,N'待申请',N'Awaiting request',N'بانتظار تقديم الطلب'),
('OrderCostStatus','1',2,N'待审核',N'Pending review',N'بانتظار المراجعة'),
('OrderCostStatus','2',3,N'付款中',N'Payment in progress',N'الدفع قيد التنفيذ'),
('OrderCostStatus','3',4,N'已付款',N'Paid',N'تم الدفع'),
('OrderCostStatus','4',5,N'已退回',N'Returned',N'مُعاد للتعديل');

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
        IF EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText WITH(UPDLOCK,HOLDLOCK)
            WHERE AreaId=@area AND TextCode=@key AND IsDeleted=0)
            THROW 51002, 'Option language key already in use', 1;
        INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@area,@key,ISNULL(@code,@kind),@zh,@seq,0,0,'system',@now);
        SET @lt=SCOPE_IDENTITY();
        INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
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
    JOIN dbo.tb_Basc_LangText t ON t.Id=IIF(s.Code IS NULL,k.NameLtId,i.NameLtId) AND t.IsDeleted=0
    WHERE t.DefaultVal=IIF(s.Code IS NULL,k.NameLtCn,i.NameLtCn)
      AND (SELECT COUNT(DISTINCT LanguageId) FROM dbo.tb_Basc_LangTextItem
           WHERE LangTextId=t.Id AND LanguageId IN (@en,@ar) AND IsDeleted=0 AND LangTextVal<>N'')=2)<>9
    THROW 51003, 'Incomplete order options or translations', 1;
COMMIT TRANSACTION;
