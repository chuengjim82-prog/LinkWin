-- LinkWinBase 已完成币种表改名及字段调整后执行。只迁移配置，保留两端菜单、功能、接口和角色授权的 ID。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBase' OR OBJECT_ID('dbo.tb_Basc_Currency','U') IS NULL
    OR COL_LENGTH('dbo.tb_Basc_Currency','NameLtId') IS NULL OR COL_LENGTH('dbo.tb_Basc_Currency','Symbol') <> 2
    THROW 51230,'Expected LinkWinBase with the new currency schema',1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',
        @LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51231,'Language configuration busy',1;
    DECLARE @uid int,@nick nvarchar(50),@now datetime=SYSUTCDATETIME(),
        @old varchar(64)='/api/base/currency',@new varchar(64)='/api/basc/currency',
        @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0),
        @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0);
    SELECT TOP (1) @uid=Id,@nick=NickName FROM dbo.tb_Auth_User WHERE IsAdmin=1 AND IsDeleted=0 AND IsActived=1 ORDER BY Id;
    IF @uid IS NULL OR @en IS NULL OR @ar IS NULL THROW 51232,'Missing admin or language setup',1;

    DECLARE @apps TABLE(App varchar(10) PRIMARY KEY,AppsId int,MenuId int,PageId int);
    INSERT @apps
    SELECT a.AppsCode,a.Id,m.Id,m.CrudInfoId FROM dbo.tb_Auth_AppsInfo a
    JOIN dbo.tb_Auth_AppsMenu m WITH (UPDLOCK,HOLDLOCK) ON m.AppsId=a.Id
    JOIN dbo.tb_Auth_CrudInfo f ON f.Id=m.CrudInfoId AND f.AppsId=a.Id AND f.CrudCode='currency.view' AND f.IsDeleted=0
    WHERE a.IsDeleted=0 AND m.IsDeleted=0 AND m.AllowAny=0 AND
        ((a.AppsCode='BASE' AND m.MenuCode='bass.currencies' AND m.RoutePath IN ('/base/currency','/basc/currency'))
        OR (a.AppsCode='BZSS' AND m.MenuCode='bzss.currencies' AND m.RoutePath IN ('/currency','/basc/currency')));
    IF (SELECT COUNT(*) FROM @apps)<>2 THROW 51233,'Check currency menu bindings',1;

    DECLARE @routes TABLE(App varchar(10),Verb varchar(10),Suffix varchar(10),ItemId int UNIQUE,
        PRIMARY KEY(App,Verb,Suffix));
    INSERT @routes
    SELECT a.App,v.Verb,v.Suffix,i.Id FROM @apps a
    CROSS JOIN (VALUES ('currency.lookup','GET','query',''),('currency.view','GET','query','/{id}'),
        ('currency.create','POST','create',''),('currency.edit','PUT','edit','/{id}'),
        ('currency.delete','DELETE','delete','/{id}')) v(Code,Verb,Act,Suffix)
    JOIN dbo.tb_Auth_CrudInfo f WITH (UPDLOCK,HOLDLOCK) ON f.AppsId=a.AppsId AND f.CrudCode=v.Code AND f.IsDeleted=0
        AND (f.Id=a.PageId OR f.ParentId=a.PageId)
    JOIN dbo.tb_Auth_CrudItem i WITH (UPDLOCK,HOLDLOCK) ON i.CrudInfoId=f.Id AND i.IsDeleted=0
        AND i.Method=v.Verb AND i.[Action]=v.Act AND i.ApiPath IN (@old+v.Suffix,@new+v.Suffix);
    IF @@ROWCOUNT<>10 OR EXISTS(
        SELECT 1 FROM dbo.tb_Auth_CrudItem i JOIN dbo.tb_Auth_CrudInfo f ON f.Id=i.CrudInfoId AND f.IsDeleted=0
        JOIN @apps a ON a.AppsId=f.AppsId WHERE i.IsDeleted=0 AND i.ApiPath IN (@old,@old+'/{id}',@new,@new+'/{id}')
            AND NOT EXISTS(SELECT 1 FROM @routes r WHERE r.ItemId=i.Id))
        THROW 51234,'Check existing currency API mappings',1;

    -- 保留原文本、译文和名称关联。未关联或存在重名模块时终止。
    DECLARE @area int=(SELECT Id FROM dbo.tb_Basc_LangArea WITH (UPDLOCK,HOLDLOCK)
        WHERE AppsId=0 AND AreaType=3 AND IsDeleted=0 AND AreaCode IN ('Base.Currency','Basc.Currency'));
    IF @area IS NULL OR EXISTS (
        SELECT 1 FROM dbo.tb_Basc_Currency c WITH (UPDLOCK,HOLDLOCK)
        LEFT JOIN dbo.tb_Basc_LangText t ON t.Id=c.NameLtId AND t.AreaId=@area AND t.IsDeleted=0
            AND t.TextCode=CONCAT('Name.',c.Id)
        WHERE c.IsDeleted=0 AND t.Id IS NULL)
        THROW 51235,'Check currency name links',1;
    UPDATE dbo.tb_Basc_LangArea SET AreaCode='Basc.Currency',UpdaterId=@uid,UpdaterNic=@nick,UpdateTime=@now
        WHERE Id=@area AND AreaCode='Base.Currency';
    UPDATE m SET RoutePath='/basc/currency',UpdaterId=@uid,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Auth_AppsMenu m JOIN @apps a ON m.Id=a.MenuId WHERE a.App='BASE' AND m.RoutePath='/base/currency';
    UPDATE i SET ApiPath=@new+r.Suffix,UpdaterId=@uid,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Auth_CrudItem i JOIN @routes r ON r.ItemId=i.Id WHERE i.ApiPath=@old+r.Suffix;

    -- 仅修正列表引用功能的三语名称，其余功能名称和编码沿用现有配置。
    DECLARE @labels TABLE(TextId int PRIMARY KEY,Zh nvarchar(100),En nvarchar(100),Ar nvarchar(100));
    INSERT @labels
    SELECT t.Id,CONCAT(a.App,N' · 引用币种列表'),CONCAT(a.App,N' · Lookup currencies'),CONCAT(a.App,N' · قائمة العملات')
    FROM @apps a JOIN dbo.tb_Auth_CrudInfo f ON f.AppsId=a.AppsId AND f.ParentId=a.PageId AND f.IsDeleted=0
    JOIN dbo.tb_Basc_LangText t ON t.Id=f.NameLtId AND t.IsDeleted=0 AND t.TextName=f.CrudCode
    WHERE f.CrudCode='currency.lookup';
    IF @@ROWCOUNT<>2 THROW 51236,'Check currency lookup labels',1;
    UPDATE t SET DefaultVal=l.Zh,UpdaterId=@uid,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Basc_LangText t JOIN @labels l ON l.TextId=t.Id WHERE t.DefaultVal<>l.Zh;
    UPDATE i SET LangTextVal=v.Val,UpdaterId=@uid,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Basc_LangTextItem i JOIN @labels l ON l.TextId=i.LangTextId
    CROSS APPLY (VALUES (@en,l.En),(@ar,l.Ar)) v(LanguageId,Val)
    WHERE i.LanguageId=v.LanguageId AND i.IsDeleted=0 AND i.LangTextVal<>v.Val;
    INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT l.TextId,v.LanguageId,v.Val,0,@uid,@nick,@now FROM @labels l
    CROSS APPLY (VALUES (@en,l.En),(@ar,l.Ar)) v(LanguageId,Val)
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangTextItem i WHERE i.LangTextId=l.TextId AND i.LanguageId=v.LanguageId AND i.IsDeleted=0);

    COMMIT;
    SELECT App,MenuId,PageId,(SELECT COUNT(*) FROM @routes r WHERE r.App=a.App) AS ApiMappings FROM @apps a;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
