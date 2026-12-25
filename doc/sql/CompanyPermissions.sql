-- BASE 和 BZSS 共用公司接口，但功能、角色和菜单按应用隔离。
-- 首次执行前确认没有未分配角色的普通用户。重复执行仅验证，不能自动恢复已撤销的授权。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBase' THROW 51200,'Expected LinkWinBase',1;
BEGIN TRAN;
DECLARE @lock int;
EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',
    @LockOwner='Transaction',@LockTimeout=10000;
IF @lock<0 THROW 51201,'Language configuration busy',1;
DECLARE @uid int,@nick nvarchar(128),@now datetime=SYSUTCDATETIME(),
    @fa int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaCode='Auth.CrudInfo' AND AreaType=3 AND IsDeleted=0),
    @ra int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaCode='Auth.CrudRole' AND AreaType=3 AND IsDeleted=0),
    @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0),
    @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0);
SELECT TOP(1) @uid=Id,@nick=NickName FROM dbo.tb_Auth_User WHERE IsAdmin=1 AND IsDeleted=0 AND IsActived=1 ORDER BY Id;
IF @uid IS NULL OR @fa IS NULL OR @ra IS NULL OR @en IS NULL OR @ar IS NULL THROW 51202,'Missing admin or localization setup',1;

DECLARE @spec TABLE (Seq int, Code varchar(40), Verb varchar(10), Act varchar(20), Suffix varchar(20),
    Zh nvarchar(50), En nvarchar(80), Ar nvarchar(80));
INSERT @spec VALUES
(1,'company.view','GET','query','',N'查询公司',N'View companies',N'عرض الشركات'),
(2,'company.create','POST','create','',N'新增公司',N'Create companies',N'إضافة الشركات'),
(3,'company.edit','PUT','edit','/{id}',N'编辑公司',N'Edit companies',N'تعديل الشركات'),
(4,'company.delete','DELETE','delete','/{id}',N'删除公司',N'Delete companies',N'حذف الشركات');
DECLARE @apps TABLE (AppsId int PRIMARY KEY, App varchar(10), MenuId int, Bound int, PublicMenu bit);
INSERT @apps
SELECT a.Id,a.AppsCode,m.Id,ISNULL(m.CrudInfoId,0),m.AllowAny
FROM dbo.tb_Auth_AppsInfo a JOIN dbo.tb_Auth_AppsMenu m WITH(UPDLOCK,HOLDLOCK) ON m.AppsId=a.Id
WHERE a.IsDeleted=0 AND m.IsDeleted=0 AND
 ((a.AppsCode='BASE' AND m.MenuCode='bass.companies' AND m.RoutePath='/base/company') OR
  (a.AppsCode='BZSS' AND m.MenuCode='bzss.companies' AND m.RoutePath='/companies'));
IF (SELECT COUNT(*) FROM @apps)<>2 THROW 51203,'Check company menus',1;

DECLARE @path varchar(100)='/api/base/company',@app int,@tag varchar(10),@menu int,@bound int,@public bit,
    @seq int,@code varchar(40),@verb varchar(10),@action varchar(20),@suffix varchar(20),
    @zh nvarchar(50),@english nvarchar(80),@arabic nvarchar(80),@page int,@func int,@role int,@text int,@isRole int;
WHILE EXISTS(SELECT 1 FROM @apps)
BEGIN
    SELECT TOP (1) @app=AppsId,@tag=App,@menu=MenuId,@bound=Bound,@public=PublicMenu FROM @apps ORDER BY AppsId;
    DELETE @apps WHERE AppsId=@app;
    IF @bound=0 AND EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsUser g JOIN dbo.tb_Auth_User u ON u.Id=g.UserId
        WHERE g.AppsId=@app AND g.IsDeleted=0 AND u.IsDeleted=0 AND u.IsAdmin=0)
        THROW 51204,'Review existing ordinary users before enabling company permissions',1;
    IF @bound=0 AND (EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudInfo WHERE AppsId=@app AND IsDeleted=0 AND CrudCode IN (SELECT Code FROM @spec))
        OR EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudRole WHERE AppsId=@app AND IsDeleted=0 AND RoleCode IN (SELECT Code FROM @spec))
        OR EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem i JOIN dbo.tb_Auth_CrudInfo f ON i.CrudInfoId=f.Id
           WHERE f.AppsId=@app AND f.IsDeleted=0 AND i.IsDeleted=0 AND (i.ApiPath=@path OR i.ApiPath LIKE @path+'/%')))
        THROW 51205,'Existing company permissions require manual review',1;
    SET @seq=1;
    SET @page=0;
    WHILE @seq<=4
    BEGIN
        SELECT @code=Code,@verb=Verb,@action=Act,@suffix=Suffix,@zh=Zh,@english=En,@arabic=Ar FROM @spec WHERE Seq=@seq;
        IF @bound=0
        BEGIN
            SET @isRole=0;
            WHILE @isRole<=1
            BEGIN
                INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
                VALUES(IIF(@isRole=0,@fa,@ra),CONCAT('Pending.',NEWID()),@code,CONCAT(@tag,' · ',@zh),@seq,0,@uid,@nick,@now);
                SET @text=SCOPE_IDENTITY();
                IF @isRole=0
                BEGIN
                    INSERT dbo.tb_Auth_CrudInfo(AppsId,ParentId,NameLtId,CrudCode,CrudType,DataInfoId,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
                    VALUES(@app,@page,@text,@code,IIF(@seq=1,2,3),0,@seq,0,@uid,@nick,@now);
                    SET @func=SCOPE_IDENTITY();
                    IF @seq=1 SET @page=@func;
                    INSERT dbo.tb_Auth_CrudItem(CrudInfoId,ParentId,Method,[Action],ApiPath,IsDeleted,CreatorId,CreatorNic,CreateTime)
                    SELECT @func,0,@verb,@action,@path+v.suffix,0,@uid,@nick,@now
                    FROM (VALUES(1,@suffix),(2,'/{id}')) v(n,suffix) WHERE v.n=1 OR @seq=1;
                END
                ELSE
                BEGIN
                    INSERT dbo.tb_Auth_CrudRole(AppsId,ParentId,NameLtId,RoleCode,SortIndex,IsSystem,IsActived,IsDeleted,CreatorId,CreatorNic,CreateTime)
                    VALUES(@app,0,@text,@code,@seq,0,1,0,@uid,@nick,@now);
                    SET @role=SCOPE_IDENTITY();
                    INSERT dbo.tb_Auth_CrudRoleCrud(CrudRoleId,CrudInfoId,IsDeleted,CreatorId,CreatorNic,CreateTime)
                    SELECT @role,Id,0,@uid,@nick,@now FROM dbo.tb_Auth_CrudInfo WHERE Id IN (@page,@func);
                END;
                UPDATE dbo.tb_Basc_LangText SET TextCode=CONCAT('Name.',IIF(@isRole=0,@func,@role)) WHERE Id=@text;
                INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
                VALUES(@text,@en,CONCAT(@tag,' · ',@english),0,@uid,@nick,@now),
                      (@text,@ar,CONCAT(@tag,' · ',@arabic),0,@uid,@nick,@now);
                SET @isRole+=1;
            END;
        END;
        SET @func=(SELECT Id FROM dbo.tb_Auth_CrudInfo WHERE AppsId=@app AND CrudCode=@code AND IsDeleted=0);
        SET @role=(SELECT Id FROM dbo.tb_Auth_CrudRole WHERE AppsId=@app AND RoleCode=@code AND IsDeleted=0);
        IF @seq=1 SET @page=@func;
        IF @func IS NULL OR @role IS NULL OR NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudRoleCrud WHERE CrudRoleId=@role AND CrudInfoId=@func AND IsDeleted=0)
            OR NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudRoleCrud WHERE CrudRoleId=@role AND CrudInfoId=@page AND IsDeleted=0)
            OR NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem WHERE CrudInfoId=@func AND Method=@verb AND [Action]=@action AND ApiPath=@path+@suffix AND IsDeleted=0)
            OR (@seq=1 AND NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem WHERE CrudInfoId=@func AND Method='GET' AND ApiPath=@path+'/{id}' AND IsDeleted=0))
            THROW 51206,'Check company roles and mappings',1;
        SET @seq+=1;
    END;
    IF @bound=0 UPDATE dbo.tb_Auth_AppsMenu SET CrudInfoId=@page,AllowAny=0,UpdaterId=@uid,UpdaterNic=@nick,UpdateTime=@now WHERE Id=@menu;
    ELSE IF @bound<>@page OR @public=1 THROW 51207,'Company menu has another binding',1;
    SELECT @tag AS App,@menu AS MenuId,@page AS PageId;
END;
COMMIT;
