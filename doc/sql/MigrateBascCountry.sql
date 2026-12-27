-- LinkWinBase 已完成国家表改名和列调整后执行。保留菜单、功能、接口及已有授权的主键。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBase' OR OBJECT_ID('dbo.tb_Basc_Country','U') IS NULL
    OR COL_LENGTH('dbo.tb_Basc_Country','NameLtId') IS NULL OR COL_LENGTH('dbo.tb_Basc_Country','SortIndex') IS NULL
    THROW 51220, 'Expected LinkWinBase with the new country schema', 1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin', @LockMode='Exclusive',
        @LockOwner='Transaction', @LockTimeout=10000;
    IF @lock<0 THROW 51221, 'Language configuration busy', 1;
    DECLARE @uid int, @nick nvarchar(50), @now datetime=SYSUTCDATETIME(),
        @old varchar(64)='/api/base/country', @new varchar(64)='/api/basc/country',
        @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0),
        @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0),
        @area int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaType=1 AND AreaCode='Page.Country' AND IsDeleted=0);
    SELECT TOP (1) @uid=Id, @nick=NickName FROM dbo.tb_Auth_User WHERE IsAdmin=1 AND IsDeleted=0 AND IsActived=1 ORDER BY Id;
    IF @uid IS NULL OR @area IS NULL OR @en IS NULL OR @ar IS NULL THROW 51222,'Missing admin or language setup',1;

    DECLARE @apps TABLE (App varchar(10) PRIMARY KEY, AppsId int, MenuId int, PageId int);
    INSERT @apps
    SELECT a.AppsCode,a.Id,m.Id,m.CrudInfoId
    FROM dbo.tb_Auth_AppsInfo a JOIN dbo.tb_Auth_AppsMenu m WITH (UPDLOCK,HOLDLOCK) ON m.AppsId=a.Id
    JOIN dbo.tb_Auth_CrudInfo f ON f.Id=m.CrudInfoId AND f.AppsId=a.Id AND f.CrudCode='country.view' AND f.IsDeleted=0
    WHERE a.IsDeleted=0 AND m.IsDeleted=0 AND m.AllowAny=0 AND
        ((a.AppsCode='BASE' AND m.MenuCode='bass.countries' AND m.RoutePath IN ('/base/country','/basc/country'))
        OR (a.AppsCode='BZSS' AND m.MenuCode='bzss.countries' AND m.RoutePath IN ('/country','/basc/country')));
    IF (SELECT COUNT(*) FROM @apps)<>2 THROW 51223,'Check country menu bindings',1;

    DECLARE @names TABLE (Code varchar(40) PRIMARY KEY, Zh nvarchar(80), En nvarchar(100), Ar nvarchar(100));
    INSERT @names VALUES
    ('country.view',N'查询国家信息',N'View countries',N'عرض الدول'),
    ('country.create',N'新增国家信息',N'Create countries',N'إضافة الدول'),
    ('country.edit',N'编辑国家信息',N'Edit countries',N'تعديل الدول'),
    ('country.delete',N'删除国家信息',N'Delete countries',N'حذف الدول'),
    ('country.lookup',N'引用国家列表',N'Lookup countries',N'قائمة الدول');
    DECLARE @labels TABLE (TextId int PRIMARY KEY, Zh nvarchar(200), En nvarchar(200), Ar nvarchar(200));
    INSERT @labels
    SELECT t.Id,CONCAT(a.App,N' · ',n.Zh),CONCAT(a.App,N' · ',n.En),CONCAT(a.App,N' · ',n.Ar)
    FROM @apps a JOIN dbo.tb_Auth_CrudInfo f ON f.AppsId=a.AppsId AND f.IsDeleted=0
    JOIN @names n ON n.Code=f.CrudCode
    JOIN dbo.tb_Basc_LangText t ON t.Id=f.NameLtId AND t.IsDeleted=0 AND t.TextName=f.CrudCode
    WHERE f.Id=a.PageId OR f.ParentId=a.PageId;
    IF @@ROWCOUNT<>10 THROW 51224,'Check country functions and labels',1;

    -- 每个应用的 5 个接口均需匹配，重复、缺失或意外的绑定均回滚。
    DECLARE @routes TABLE(App varchar(10), Verb varchar(10), Suffix varchar(10), ItemId int UNIQUE,
        PRIMARY KEY(App,Verb,Suffix));
    INSERT @routes
    SELECT a.App,v.Verb,v.Suffix,i.Id FROM @apps a
    CROSS JOIN (VALUES ('country.lookup','GET','query',''),('country.view','GET','query','/{id}'),
        ('country.create','POST','create',''),('country.edit','PUT','edit','/{id}'),
        ('country.delete','DELETE','delete','/{id}')) v(Code,Verb,Act,Suffix)
    JOIN dbo.tb_Auth_CrudInfo f ON f.AppsId=a.AppsId AND f.CrudCode=v.Code AND f.IsDeleted=0
    JOIN dbo.tb_Auth_CrudItem i WITH (UPDLOCK,HOLDLOCK) ON i.CrudInfoId=f.Id AND i.IsDeleted=0
        AND i.Method=v.Verb AND i.[Action]=v.Act AND i.ApiPath IN (@old+v.Suffix,@new+v.Suffix);
    IF @@ROWCOUNT<>10 OR EXISTS(
        SELECT 1 FROM dbo.tb_Auth_CrudItem i JOIN dbo.tb_Auth_CrudInfo f ON f.Id=i.CrudInfoId AND f.IsDeleted=0
        JOIN @apps a ON a.AppsId=f.AppsId WHERE i.IsDeleted=0 AND i.ApiPath IN (@old,@old+'/{id}',@new,@new+'/{id}')
            AND NOT EXISTS(SELECT 1 FROM @routes r WHERE r.ItemId=i.Id))
        THROW 51225,'Check existing country API mappings',1;

    -- 保留国家名称模块及文本 ID，核对每条名称的唯一归属后再改模块编码和排序。
    DECLARE @data int=(SELECT Id FROM dbo.tb_Basc_LangArea WITH (UPDLOCK,HOLDLOCK)
        WHERE AppsId=0 AND AreaType=3 AND IsDeleted=0 AND AreaCode IN ('Base.Country','Basc.Country'));
    IF @data IS NULL OR EXISTS (
        SELECT 1 FROM dbo.tb_Basc_Country c WITH (UPDLOCK,HOLDLOCK)
        LEFT JOIN dbo.tb_Basc_LangText t ON t.Id=c.NameLtId AND t.AreaId=@data AND t.IsDeleted=0
            AND t.TextCode=CONCAT('Name.',c.Id)
        WHERE c.IsDeleted=0 AND t.Id IS NULL)
        THROW 51227,'Check country name links',1;
    UPDATE dbo.tb_Basc_LangArea SET AreaCode='Basc.Country',UpdaterId=@uid,UpdaterNic=@nick,UpdateTime=@now
        WHERE Id=@data AND AreaCode='Base.Country';
    UPDATE t SET SortIndex=c.SortIndex,UpdaterId=@uid,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Basc_LangText t JOIN dbo.tb_Basc_Country c ON c.NameLtId=t.Id
    WHERE c.IsDeleted=0 AND t.AreaId=@data AND t.IsDeleted=0 AND t.SortIndex<>c.SortIndex;

    UPDATE m SET RoutePath='/basc/country',UpdaterId=@uid,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Auth_AppsMenu m JOIN @apps a ON m.Id=a.MenuId WHERE a.App='BASE' AND m.RoutePath='/base/country';
    UPDATE i SET ApiPath=@new+r.Suffix,UpdaterId=@uid,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Auth_CrudItem i JOIN @routes r ON r.ItemId=i.Id WHERE i.ApiPath=@old+r.Suffix;

    DECLARE @fields TABLE (Code varchar(50) PRIMARY KEY, Zh nvarchar(80), En nvarchar(100), Ar nvarchar(100));
    INSERT @fields VALUES
    ('sortIndex',N'排序',N'Sort order',N'الترتيب'),
    ('InvalidNumber',N'排序必须是 -2147483648 至 2147483647 之间的整数',N'Enter an integer from -2147483648 to 2147483647 for the sort order.',N'أدخل عددًا صحيحًا بين ‎-2147483648 و2147483647 للترتيب.');
    INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT @area,s.Code,s.Code,s.Zh,0,0,@uid,@nick,@now FROM @fields s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText t WHERE t.AreaId=@area AND t.TextCode=s.Code AND t.IsDeleted=0);
    INSERT @labels
    SELECT t.Id,s.Zh,s.En,s.Ar FROM dbo.tb_Basc_LangText t JOIN @fields s ON s.Code=t.TextCode
    WHERE t.AreaId=@area AND t.IsDeleted=0;
    IF @@ROWCOUNT<>2 THROW 51226,'Check country field labels',1;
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

    -- 仅停用国家页面已移除字段的资源，保留其他模块同名字段。
    DECLARE @obsolete TABLE(Id int PRIMARY KEY);
    INSERT @obsolete SELECT Id FROM dbo.tb_Basc_LangText WHERE AreaId=@area AND IsDeleted=0
        AND TextCode IN ('currency','timeZone');
    UPDATE dbo.tb_Basc_LangTextItem SET IsDeleted=1,DeleterId=@uid,DeleterNic=@nick,DeleteTime=@now
        WHERE LangTextId IN (SELECT Id FROM @obsolete) AND IsDeleted=0;
    UPDATE dbo.tb_Basc_LangText SET IsDeleted=1,DeleterId=@uid,DeleterNic=@nick,DeleteTime=@now
        WHERE Id IN (SELECT Id FROM @obsolete);

    COMMIT;
    SELECT App,MenuId,PageId,(SELECT COUNT(*) FROM @routes r WHERE r.App=a.App) AS ApiMappings FROM @apps a;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
