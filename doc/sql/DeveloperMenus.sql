-- 在 BASE 的菜单管理中维护开发工具。重复运行保留已配置的排序和图标。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBase' THROW 51000, 'Expected LinkWinBase', 1;
BEGIN TRANSACTION;
DECLARE @app int = (SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BASE' AND IsDeleted=0);
DECLARE @creator int, @nick nvarchar(128);
SELECT TOP (1) @creator=Id, @nick=NickName FROM dbo.tb_Auth_User
WHERE IsAdmin=1 AND IsDeleted=0 AND IsActived=1 ORDER BY Id;
IF @app IS NULL OR @creator IS NULL THROW 51001, 'Missing BASE app or administrator', 1;

DECLARE @root int = (SELECT Id FROM dbo.tb_Auth_AppsMenu WITH (UPDLOCK,HOLDLOCK)
    WHERE AppsId=@app AND IsDeleted=0 AND (MenuCode='dev' OR MenuName=N'开发管理'));
IF @root IS NULL
BEGIN
    INSERT dbo.tb_Auth_AppsMenu
        (AppsId,ParentId,MenuCode,MenuName,MenuType,IconName,SortIndex,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
    VALUES (@app,0,'dev',N'开发管理','dir','CodeOutlined',100,0,0,0,@creator,@nick,SYSUTCDATETIME());
    SET @root=SCOPE_IDENTITY();
END;
IF NOT EXISTS (SELECT 1 FROM dbo.tb_Auth_AppsMenu WHERE Id=@root AND MenuCode='dev' AND MenuName=N'开发管理'
    AND ParentId=0 AND MenuType='dir' AND AllowAny=0)
    THROW 51002, 'Conflicting developer menu', 1;

DECLARE @pages TABLE (code varchar(50), title nvarchar(50), icon varchar(50), route varchar(80), idx int);
INSERT @pages VALUES
    ('dev.components',N'组件展示','AppstoreOutlined','/dev/components',10),
    ('dev.guide',N'组件手册','BookOutlined','/dev/component-guide',20);
INSERT dbo.tb_Auth_AppsMenu
    (AppsId,ParentId,MenuCode,MenuName,MenuType,IconName,RoutePath,SortIndex,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT @app,@root,p.code,p.title,'menu',p.icon,p.route,p.idx,0,0,0,@creator,@nick,SYSUTCDATETIME()
FROM @pages p WHERE NOT EXISTS (
    SELECT 1 FROM dbo.tb_Auth_AppsMenu m WITH (UPDLOCK,HOLDLOCK)
    WHERE m.AppsId=@app AND m.IsDeleted=0 AND (m.MenuCode=p.code OR m.RoutePath=p.route OR m.MenuName=p.title));
IF EXISTS (SELECT 1 FROM @pages p WHERE 1 <> (
    SELECT COUNT(*) FROM dbo.tb_Auth_AppsMenu m WHERE m.AppsId=@app AND m.ParentId=@root AND m.IsDeleted=0
    AND m.MenuCode=p.code AND m.MenuName=p.title AND m.RoutePath=p.route AND m.MenuType='menu' AND m.AllowAny=0))
    THROW 51003, 'Conflicting developer page', 1;
COMMIT;
SELECT Id,ParentId,MenuCode,MenuName,RoutePath,SortIndex,AllowAny FROM dbo.tb_Auth_AppsMenu
WHERE AppsId=@app AND IsDeleted=0 AND (Id=@root OR ParentId=@root) ORDER BY ParentId,SortIndex;
