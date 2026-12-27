-- LinkWinBase 已完成城市表改名及字段调整后执行。只迁移配置，保留两端菜单、功能、接口和角色授权的 ID。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBase' OR OBJECT_ID('dbo.tb_Basc_City','U') IS NULL
    OR COL_LENGTH('dbo.tb_Basc_City','NameLtId') IS NULL OR COL_LENGTH('dbo.tb_Basc_City','CountryId') IS NULL
    THROW 51240,'Expected LinkWinBase with the new city schema',1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',
        @LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51241,'Language configuration busy',1;
    DECLARE @uid int,@nick nvarchar(50),@now datetime=SYSUTCDATETIME(),
        @old varchar(64)='/api/base/city',@new varchar(64)='/api/basc/city',
        @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0),
        @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0);
    SELECT TOP (1) @uid=Id,@nick=NickName FROM dbo.tb_Auth_User WHERE IsAdmin=1 AND IsDeleted=0 AND IsActived=1 ORDER BY Id;
    IF @uid IS NULL OR @en IS NULL OR @ar IS NULL THROW 51242,'Missing admin or language setup',1;

    DECLARE @apps TABLE(App varchar(10) PRIMARY KEY,AppsId int,MenuId int,PageId int);
    INSERT @apps
    SELECT a.AppsCode,a.Id,m.Id,m.CrudInfoId FROM dbo.tb_Auth_AppsInfo a
    JOIN dbo.tb_Auth_AppsMenu m WITH (UPDLOCK,HOLDLOCK) ON m.AppsId=a.Id
    JOIN dbo.tb_Auth_CrudInfo f ON f.Id=m.CrudInfoId AND f.AppsId=a.Id AND f.CrudCode='city.view' AND f.IsDeleted=0
    WHERE a.IsDeleted=0 AND m.IsDeleted=0 AND m.AllowAny=0 AND
        ((a.AppsCode='BASE' AND m.MenuCode='bass.cities' AND m.RoutePath IN ('/base/city','/basc/city'))
        OR (a.AppsCode='BZSS' AND m.MenuCode='bzss.cities' AND m.RoutePath IN ('/city','/basc/city')));
    IF (SELECT COUNT(*) FROM @apps)<>2 THROW 51243,'Check city menu bindings',1;

    DECLARE @routes TABLE(App varchar(10),Verb varchar(10),Suffix varchar(10),ItemId int UNIQUE,
        PRIMARY KEY(App,Verb,Suffix));
    INSERT @routes
    SELECT a.App,v.Verb,v.Suffix,i.Id FROM @apps a
    CROSS JOIN (VALUES ('city.lookup','GET','query',''),('city.view','GET','query','/{id}'),
        ('city.create','POST','create',''),('city.edit','PUT','edit','/{id}'),
        ('city.delete','DELETE','delete','/{id}')) v(Code,Verb,Act,Suffix)
    JOIN dbo.tb_Auth_CrudInfo f WITH (UPDLOCK,HOLDLOCK) ON f.AppsId=a.AppsId AND f.CrudCode=v.Code AND f.IsDeleted=0
        AND (f.Id=a.PageId OR f.ParentId=a.PageId)
    JOIN dbo.tb_Auth_CrudItem i WITH (UPDLOCK,HOLDLOCK) ON i.CrudInfoId=f.Id AND i.IsDeleted=0
        AND i.Method=v.Verb AND i.[Action]=v.Act AND i.ApiPath IN (@old+v.Suffix,@new+v.Suffix);
    IF @@ROWCOUNT<>10 OR EXISTS(
        SELECT 1 FROM dbo.tb_Auth_CrudItem i JOIN dbo.tb_Auth_CrudInfo f ON f.Id=i.CrudInfoId AND f.IsDeleted=0
        JOIN @apps a ON a.AppsId=f.AppsId WHERE i.IsDeleted=0 AND i.ApiPath IN (@old,@old+'/{id}',@new,@new+'/{id}')
            AND NOT EXISTS(SELECT 1 FROM @routes r WHERE r.ItemId=i.Id))
        THROW 51244,'Check existing city API mappings',1;

    -- 保留原文本、译文和名称关联。未关联或存在重名模块时终止。
    DECLARE @area int=(SELECT Id FROM dbo.tb_Basc_LangArea WITH (UPDLOCK,HOLDLOCK)
        WHERE AppsId=0 AND AreaType=3 AND IsDeleted=0 AND AreaCode IN ('Base.City','Basc.City'));
    IF @area IS NULL OR EXISTS (
        SELECT 1 FROM dbo.tb_Basc_City c WITH (UPDLOCK,HOLDLOCK)
        LEFT JOIN dbo.tb_Basc_Country co ON co.Id=c.CountryId AND co.IsDeleted=0
        LEFT JOIN dbo.tb_Basc_LangText t ON t.Id=c.NameLtId AND t.AreaId=@area AND t.IsDeleted=0
            AND t.TextCode=CONCAT('Name.',c.Id)
        WHERE c.IsDeleted=0 AND (co.Id IS NULL OR t.Id IS NULL OR NULLIF(TRIM(t.DefaultVal),N'') IS NULL))
        THROW 51245,'Check city country and name links',1;
    UPDATE dbo.tb_Basc_LangArea SET AreaCode='Basc.City',UpdaterId=@uid,UpdaterNic=@nick,UpdateTime=@now
        WHERE Id=@area AND AreaCode='Base.City';
    UPDATE m SET RoutePath='/basc/city',UpdaterId=@uid,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Auth_AppsMenu m JOIN @apps a ON m.Id=a.MenuId WHERE a.App='BASE' AND m.RoutePath='/base/city';
    UPDATE i SET ApiPath=@new+r.Suffix,UpdaterId=@uid,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Auth_CrudItem i JOIN @routes r ON r.ItemId=i.Id WHERE i.ApiPath=@old+r.Suffix;

    -- 修正列表引用功能的三语名称，其余功能名称和编码沿用现有配置。
    DECLARE @labels TABLE(TextId int PRIMARY KEY,Zh nvarchar(100),En nvarchar(100),Ar nvarchar(100));
    INSERT @labels
    SELECT t.Id,CONCAT(a.App,N' · 引用城市列表'),CONCAT(a.App,N' · Lookup cities'),CONCAT(a.App,N' · قائمة المدن')
    FROM @apps a JOIN dbo.tb_Auth_CrudInfo f ON f.AppsId=a.AppsId AND f.ParentId=a.PageId AND f.IsDeleted=0
    JOIN dbo.tb_Basc_LangText t ON t.Id=f.NameLtId AND t.IsDeleted=0 AND t.TextName=f.CrudCode
    WHERE f.CrudCode='city.lookup';
    IF @@ROWCOUNT<>2 THROW 51246,'Check city lookup labels',1;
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

    -- 仅同步仍为旧默认值的地址选择器提示，保留自行维护的译文。
    DECLARE @captions TABLE (Code varchar(50) PRIMARY KEY,OldZh nvarchar(200),Zh nvarchar(200),
        OldEn nvarchar(200),En nvarchar(200),OldAr nvarchar(200),Ar nvarchar(200));
    INSERT @captions VALUES
    ('CitySearch',N'搜索城市名称或本地名',N'搜索城市名称或译名',
        N'Search by city or local name',N'Search by city name or translation',
        N'ابحث باسم المدينة أو اسمها المحلي',N'ابحث باسم المدينة أو ترجمته'),
    ('LongCity',N'（本地名超过 {limit} 个字符）{name}',N'（城市中文名超过 {limit} 个字符）{name}',
        N'(Local name exceeds {limit} characters) {name}',N'(Chinese city name exceeds {limit} characters) {name}',
        N'(يتجاوز الاسم المحلي {limit} حرفًا) {name}',N'(يتجاوز اسم المدينة بالصينية {limit} حرفًا) {name}');
    DECLARE @customer int=(SELECT Id FROM dbo.tb_Basc_LangArea
        WHERE AreaCode='Page.Customer' AND AreaType=1 AND AppsId=0 AND IsDeleted=0);
    UPDATE t SET DefaultVal=c.Zh,UpdaterId=@uid,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Basc_LangText t JOIN @captions c ON c.Code=t.TextCode
    WHERE t.AreaId=@customer AND t.IsDeleted=0 AND t.DefaultVal=c.OldZh;
    UPDATE i SET LangTextVal=v.Val,UpdaterId=@uid,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Basc_LangTextItem i JOIN dbo.tb_Basc_LangText t ON i.LangTextId=t.Id
    JOIN @captions c ON c.Code=t.TextCode
    CROSS APPLY (VALUES (@en,c.OldEn,c.En),(@ar,c.OldAr,c.Ar)) v(LanguageId,OldVal,Val)
    WHERE t.AreaId=@customer AND t.IsDeleted=0 AND i.LanguageId=v.LanguageId AND i.IsDeleted=0 AND i.LangTextVal=v.OldVal;

    COMMIT;
    SELECT App,MenuId,PageId,(SELECT COUNT(*) FROM @routes r WHERE r.App=a.App) AS ApiMappings FROM @apps a;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
