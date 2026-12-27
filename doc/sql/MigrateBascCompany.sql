-- LinkWinBase 已完成公司表改名和列调整后执行。保留菜单、功能、接口及已有授权的主键。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBase' OR OBJECT_ID('dbo.tb_Basc_Company','U') IS NULL
    OR COL_LENGTH('dbo.tb_Basc_Company','NameLc') IS NULL OR COL_LENGTH('dbo.tb_Basc_Company','ExpDate') IS NULL
    THROW 51210, 'Expected LinkWinBase with the new company schema', 1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin', @LockMode='Exclusive',
        @LockOwner='Transaction', @LockTimeout=10000;
    IF @lock<0 THROW 51211, 'Language configuration busy', 1;
    DECLARE @uid int, @nick nvarchar(50), @now datetime=SYSUTCDATETIME(),
        @old varchar(64)='/api/base/company', @new varchar(64)='/api/basc/company',
        @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0),
        @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0),
        @area int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaType=1 AND AreaCode='Page.Company' AND IsDeleted=0);
    SELECT TOP (1) @uid=Id, @nick=NickName FROM dbo.tb_Auth_User WHERE IsAdmin=1 AND IsDeleted=0 AND IsActived=1 ORDER BY Id;
    IF @uid IS NULL OR @area IS NULL OR @en IS NULL OR @ar IS NULL THROW 51212,'Missing admin or language setup',1;

    DECLARE @apps TABLE (App varchar(10) PRIMARY KEY, AppsId int, MenuId int, PageId int);
    INSERT @apps
    SELECT a.AppsCode,a.Id,m.Id,m.CrudInfoId
    FROM dbo.tb_Auth_AppsInfo a JOIN dbo.tb_Auth_AppsMenu m WITH (UPDLOCK,HOLDLOCK) ON m.AppsId=a.Id
    JOIN dbo.tb_Auth_CrudInfo f ON f.Id=m.CrudInfoId AND f.AppsId=a.Id AND f.CrudCode='company.view' AND f.IsDeleted=0
    WHERE a.IsDeleted=0 AND m.IsDeleted=0 AND m.AllowAny=0 AND
        ((a.AppsCode='BASE' AND m.MenuCode='bass.companies' AND m.RoutePath IN ('/base/company','/basc/company'))
        OR (a.AppsCode='BZSS' AND m.MenuCode='bzss.companies' AND m.RoutePath IN ('/company','/basc/company')));
    IF (SELECT COUNT(*) FROM @apps)<>2 THROW 51213,'Check company menu bindings',1;

    DECLARE @names TABLE (Code varchar(40) PRIMARY KEY, Zh nvarchar(80), En nvarchar(100), Ar nvarchar(100));
    INSERT @names VALUES
    ('company.view',N'查询公司主体',N'View legal entities',N'عرض الكيانات القانونية'),
    ('company.create',N'新增公司主体',N'Create legal entities',N'إضافة الكيانات القانونية'),
    ('company.edit',N'编辑公司主体',N'Edit legal entities',N'تعديل الكيانات القانونية'),
    ('company.delete',N'删除公司主体',N'Delete legal entities',N'حذف الكيانات القانونية');
    DECLARE @labels TABLE (TextId int PRIMARY KEY, Zh nvarchar(200), En nvarchar(200), Ar nvarchar(200));
    INSERT @labels
    SELECT t.Id,CONCAT(a.App,N' · ',n.Zh),CONCAT(a.App,N' · ',n.En),CONCAT(a.App,N' · ',n.Ar)
    FROM @apps a JOIN dbo.tb_Auth_CrudInfo f ON f.AppsId=a.AppsId AND f.IsDeleted=0
    JOIN @names n ON n.Code=f.CrudCode
    JOIN dbo.tb_Basc_LangText t ON t.Id=f.NameLtId AND t.IsDeleted=0 AND t.TextName=f.CrudCode
    WHERE f.Id=a.PageId OR f.ParentId=a.PageId;
    IF @@ROWCOUNT<>8 THROW 51214,'Check company functions and labels',1;

    -- 每个应用的 5 个接口均需匹配，重复、缺失或意外的绑定均回滚。
    DECLARE @routes TABLE(App varchar(10), Verb varchar(10), Suffix varchar(10), ItemId int UNIQUE,
        PRIMARY KEY(App,Verb,Suffix));
    INSERT @routes
    SELECT a.App,v.Verb,v.Suffix,i.Id FROM @apps a
    CROSS JOIN (VALUES ('company.view','GET','query',''),('company.view','GET','query','/{id}'),
        ('company.create','POST','create',''),('company.edit','PUT','edit','/{id}'),
        ('company.delete','DELETE','delete','/{id}')) v(Code,Verb,Act,Suffix)
    JOIN dbo.tb_Auth_CrudInfo f ON f.AppsId=a.AppsId AND f.CrudCode=v.Code AND f.IsDeleted=0
    JOIN dbo.tb_Auth_CrudItem i WITH (UPDLOCK,HOLDLOCK) ON i.CrudInfoId=f.Id AND i.IsDeleted=0
        AND i.Method=v.Verb AND i.[Action]=v.Act AND i.ApiPath IN (@old+v.Suffix,@new+v.Suffix);
    IF @@ROWCOUNT<>10 OR EXISTS(
        SELECT 1 FROM dbo.tb_Auth_CrudItem i JOIN dbo.tb_Auth_CrudInfo f ON f.Id=i.CrudInfoId AND f.IsDeleted=0
        JOIN @apps a ON a.AppsId=f.AppsId WHERE i.IsDeleted=0 AND i.ApiPath IN (@old,@old+'/{id}',@new,@new+'/{id}')
            AND NOT EXISTS(SELECT 1 FROM @routes r WHERE r.ItemId=i.Id))
        THROW 51215,'Check existing company API mappings',1;

    UPDATE m SET RoutePath='/basc/company',UpdaterId=@uid,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Auth_AppsMenu m JOIN @apps a ON m.Id=a.MenuId WHERE a.App='BASE' AND m.RoutePath='/base/company';
    UPDATE i SET ApiPath=@new+r.Suffix,UpdaterId=@uid,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Auth_CrudItem i JOIN @routes r ON r.ItemId=i.Id WHERE i.ApiPath=@old+r.Suffix;

    DECLARE @fields TABLE (Code varchar(50) PRIMARY KEY, Zh nvarchar(80), En nvarchar(100), Ar nvarchar(100));
    INSERT @fields VALUES
    ('code',N'主体编码',N'Company code',N'رمز الشركة'),
    ('nameLc',N'公司名称',N'Company name',N'اسم الشركة'),
    ('nameEn',N'英文名称',N'English name',N'الاسم بالإنجليزية'),
    ('crNumber',N'登记证编号',N'Registration certificate number',N'رقم شهادة التسجيل'),
    ('legalName',N'法人姓名',N'Legal representative',N'اسم الممثل القانوني'),
    ('countryId',N'注册国家',N'Country of registration',N'بلد التسجيل'),
    ('regDate',N'注册日期',N'Registration date',N'تاريخ التسجيل'),
    ('expDate',N'有效期至',N'Valid until',N'صالح حتى'),
    ('isActived',N'启用',N'Enabled',N'مفعّلة'),
    ('remark',N'备注',N'Remarks',N'ملاحظات');
    UPDATE t SET TextCode=v.NewCode, TextName=v.NewCode,UpdaterId=@uid,UpdaterNic=@nick,UpdateTime=@now
    FROM dbo.tb_Basc_LangText t JOIN (VALUES ('cnName','nameLc'),('enName','nameEn'),('legalMan','legalName')) v(OldCode,NewCode)
        ON t.TextCode=v.OldCode
    WHERE t.AreaId=@area AND t.IsDeleted=0 AND NOT EXISTS
        (SELECT 1 FROM dbo.tb_Basc_LangText x WHERE x.AreaId=@area AND x.TextCode=v.NewCode AND x.IsDeleted=0);
    INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT @area,s.Code,s.Code,s.Zh,0,0,@uid,@nick,@now FROM @fields s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText t WHERE t.AreaId=@area AND t.TextCode=s.Code AND t.IsDeleted=0);
    INSERT @labels
    SELECT t.Id,s.Zh,s.En,s.Ar FROM dbo.tb_Basc_LangText t JOIN @fields s ON s.Code=t.TextCode
    WHERE t.AreaId=@area AND t.IsDeleted=0;
    IF @@ROWCOUNT<>10 THROW 51216,'Check company field labels',1;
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

    -- 仅停用公司页面已移除字段的资源，保留其他模块同名字段。
    DECLARE @obsolete TABLE(Id int PRIMARY KEY);
    INSERT @obsolete SELECT Id FROM dbo.tb_Basc_LangText WHERE AreaId=@area AND IsDeleted=0
        AND TextCode IN ('statusI','statusS','cityName','address','phone','email','cnName','enName','legalMan');
    UPDATE dbo.tb_Basc_LangTextItem SET IsDeleted=1,DeleterId=@uid,DeleterNic=@nick,DeleteTime=@now
        WHERE LangTextId IN (SELECT Id FROM @obsolete) AND IsDeleted=0;
    UPDATE dbo.tb_Basc_LangText SET IsDeleted=1,DeleterId=@uid,DeleterNic=@nick,DeleteTime=@now
        WHERE Id IN (SELECT Id FROM @obsolete);
    DECLARE @hint int=(SELECT t.Id FROM dbo.tb_Basc_LangText t JOIN dbo.tb_Basc_LangArea a ON a.Id=t.AreaId
        WHERE a.AreaCode='Page.CrudItem' AND a.AppsId=0 AND a.IsDeleted=0 AND t.TextCode='PathHint' AND t.IsDeleted=0);
    UPDATE dbo.tb_Basc_LangText SET DefaultVal=REPLACE(DefaultVal,@old,@new),UpdaterId=@uid,UpdaterNic=@nick,UpdateTime=@now
        WHERE Id=@hint AND DefaultVal LIKE '%'+@old+'%';
    UPDATE dbo.tb_Basc_LangTextItem SET LangTextVal=REPLACE(LangTextVal,@old,@new),UpdaterId=@uid,UpdaterNic=@nick,UpdateTime=@now
        WHERE LangTextId=@hint AND IsDeleted=0 AND LangTextVal LIKE '%'+@old+'%';

    COMMIT;
    SELECT App,MenuId,PageId,(SELECT COUNT(*) FROM @routes r WHERE r.App=a.App) AS ApiMappings FROM @apps a;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
