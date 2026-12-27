-- LinkWinBase 模块路由迁移。预检默认只读。切换前先停止旧 Base、Bzss API，再将 @Apply 改为 1。
-- 如需退回上一版本，先停新版，再同时设置 @Apply 和 @Reverse 为 1。
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET LOCK_TIMEOUT 10000;
IF DB_NAME() <> N'LinkWinBase' THROW 51801, 'Expected LinkWinBase', 1;
DECLARE @Apply bit = 0, @Reverse bit = 0;
DECLARE @pages TABLE (App varchar(10), OldPath varchar(150), NewPath varchar(150),
    PRIMARY KEY(App,OldPath), UNIQUE(App,NewPath));
INSERT @pages VALUES
    ('BASE', '/auth/apps-users', '/auth/app-access'),
    ('BASE', '/auth/sessions', '/auth/session'),
    ('BASE', '/auth/departments', '/auth/department'),
    ('BASE', '/auth/employees', '/auth/employee'),
    ('BASE', '/languages', '/basc/language'),
    ('BASE', '/lang-texts', '/basc/lang-text'),
    ('BZSS', '/currency', '/basc/currency'),
    ('BZSS', '/company', '/basc/company'),
    ('BZSS', '/country', '/basc/country'),
    ('BZSS', '/city', '/basc/city'),
    ('BZSS', '/customers', '/base/customer'),
    ('BZSS', '/customer-receivers', '/base/cs-receiver'),
    ('BZSS', '/suppliers', '/base/supplier'),
    ('BZSS', '/serv-kinds', '/base/services'),
    ('BZSS', '/serv4-item-attns', '/base/serv4-item-attn'),
    ('BZSS', '/fee-items', '/finis/fee-item'),
    ('BZSS', '/serv4-item-costs', '/base/serv4-item-cost'),
    ('BZSS', '/bj-template', '/finsxs/bj-tpl-info'),
    ('BZSS', '/bj-quote', '/finsxs/bj-info'),
    ('BZSS', '/cg-bj-template', '/finscg/bj-tpl-info'),
    ('BZSS', '/cg-bj-quote', '/finscg/bj-info'),
    ('BZSS', '/consignees', '/base/consignee'),
    ('BZSS', '/consignee-nos', '/base/consignee-no'),
    ('BZSS', '/sea-order', '/order/sea-order'),
    ('BZSS', '/serv5-statuses', '/base/serv5-status'),
    ('BZSS', '/fee-item-x', '/finis/fee-item-x');

-- 语言目录读取与语言增改删合并到同一资源，回退时按 HTTP 方法区分。
DECLARE @api TABLE (App varchar(10), OldPath varchar(150), NewPath varchar(150), IsGet bit,
    PRIMARY KEY(App,OldPath));
INSERT @api VALUES
    ('BASE', '/api/auth/access/apps', '/api/auth/app-access', NULL),
    ('BASE', '/api/auth/access/sessions', '/api/auth/session', NULL),
    ('BASE', '/api/auth/organization/departments', '/api/auth/department', NULL),
    ('BASE', '/api/auth/organization/employees', '/api/auth/employee', NULL),
    ('BASE', '/api/basc/language-catalog', '/api/basc/language', 1),
    ('BASE', '/api/basc/languages', '/api/basc/language', 0),
    ('BASE', '/api/basc/lang-areas', '/api/basc/lang-area', NULL),
    ('BASE', '/api/basc/lang-texts', '/api/basc/lang-text', NULL),
    ('BZSS', '/api/sea-order', '/api/order/sea-order', NULL);

BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock=sys.sp_getapplock @Resource='LinkWin.ModuleRoutes',@LockMode='Exclusive',
         @LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51802, 'Module route migration busy', 1;
    DECLARE @apps TABLE (Id int PRIMARY KEY, Code varchar(10) UNIQUE NOT NULL);
    INSERT @apps SELECT Id,AppsCode FROM dbo.tb_Auth_AppsInfo WITH (HOLDLOCK)
        WHERE IsDeleted=0 AND AppsCode IN ('BASE','BZSS');
    IF (SELECT COUNT(*) FROM @apps)<>2 THROW 51803, 'Expected BASE and BZSS', 1;

    DECLARE @menus TABLE (Id int PRIMARY KEY, AppId int, RoutePath nvarchar(1000), Redirect nvarchar(1000), CrudInfoId int);
    ;WITH paths AS (
        SELECT App, IIF(@Reverse=1,NewPath,OldPath) src, IIF(@Reverse=1,OldPath,NewPath) dst FROM @pages
    )
    INSERT @menus
    SELECT m.Id,m.AppsId,
        COALESCE(STUFF(m.RoutePath,1,LEN(p.src),p.dst),m.RoutePath),
        COALESCE(STUFF(m.Redirect,1,LEN(d.src),d.dst),m.Redirect),m.CrudInfoId
    FROM dbo.tb_Auth_AppsMenu m WITH (UPDLOCK,HOLDLOCK)
    JOIN @apps a ON a.Id=m.AppsId
    LEFT JOIN paths p ON p.App=a.Code AND (m.RoutePath=p.src OR m.RoutePath LIKE p.src+'[/?#]%')
    LEFT JOIN paths d ON d.App=a.Code AND (m.Redirect=d.src OR m.Redirect LIKE d.src+'[/?#]%')
    WHERE m.IsDeleted=0 AND (p.src IS NOT NULL OR d.src IS NOT NULL);

    IF EXISTS (SELECT 1 FROM @menus c JOIN dbo.tb_Auth_AppsMenu m
        ON m.AppsId=c.AppId AND m.Id<>c.Id AND m.IsDeleted=0 AND m.RoutePath=c.RoutePath
        WHERE ISNULL(c.RoutePath,'')<>'')
        THROW 51804, 'Menu path conflict within an application', 1;

    DECLARE @rights TABLE (Id int PRIMARY KEY, AppId int, CrudInfoId int, Verb varchar(20),
        OldPath varchar(500), NewPath varchar(500), UNIQUE(AppId,Verb,NewPath));
    ;WITH paths AS (
        SELECT App, IIF(@Reverse=1,NewPath,OldPath) src, IIF(@Reverse=1,OldPath,NewPath) dst, IsGet FROM @api
    )
    INSERT @rights
    SELECT i.Id,f.AppsId,i.CrudInfoId,i.Method,i.ApiPath,STUFF(i.ApiPath,1,LEN(p.src),p.dst)
    FROM dbo.tb_Auth_CrudItem i WITH (UPDLOCK,HOLDLOCK)
    JOIN dbo.tb_Auth_CrudInfo f WITH (HOLDLOCK) ON f.Id=i.CrudInfoId AND f.IsDeleted=0
    JOIN @apps a ON a.Id=f.AppsId
    JOIN paths p ON p.App=a.Code AND (i.ApiPath=p.src OR i.ApiPath LIKE p.src+'/%')
        AND (p.IsGet IS NULL OR p.IsGet=IIF(i.Method='GET',1,0))
    WHERE i.IsDeleted=0;

    IF EXISTS (SELECT 1 FROM @rights c JOIN dbo.tb_Auth_CrudInfo f ON f.AppsId=c.AppId AND f.IsDeleted=0
        JOIN dbo.tb_Auth_CrudItem i ON i.CrudInfoId=f.Id AND i.IsDeleted=0
        AND i.Id<>c.Id AND i.Method=c.Verb AND i.ApiPath=c.NewPath)
        THROW 51805, 'API method and path conflict within an application', 1;

    DECLARE @m int=(SELECT COUNT(*) FROM @menus), @n int=(SELECT COUNT(*) FROM @rights);
    IF @Apply=1
    BEGIN
        UPDATE m SET RoutePath=c.RoutePath,Redirect=c.Redirect FROM dbo.tb_Auth_AppsMenu m
        JOIN @menus c ON c.Id=m.Id WHERE m.IsDeleted=0;
        IF @@ROWCOUNT<>@m THROW 51806, 'Menu count changed', 1;
        UPDATE i SET ApiPath=c.NewPath FROM dbo.tb_Auth_CrudItem i JOIN @rights c ON c.Id=i.Id
        WHERE i.IsDeleted=0 AND i.ApiPath=c.OldPath;
        IF @@ROWCOUNT<>@n THROW 51807, 'Permission count changed', 1;

        IF EXISTS (SELECT 1 FROM @menus c JOIN dbo.tb_Auth_AppsMenu m ON m.Id=c.Id
            WHERE ISNULL(m.RoutePath,'')<>ISNULL(c.RoutePath,'') OR ISNULL(m.Redirect,'')<>ISNULL(c.Redirect,'')
               OR ISNULL(m.CrudInfoId,0)<>ISNULL(c.CrudInfoId,0))
        OR EXISTS (SELECT 1 FROM @rights c JOIN dbo.tb_Auth_CrudItem i ON i.Id=c.Id
            WHERE i.ApiPath<>c.NewPath OR i.Method<>c.Verb OR i.CrudInfoId<>c.CrudInfoId)
            THROW 51808, 'Verify paths and permission links', 1;
    END;
    COMMIT;
    SELECT @Apply AS Applied,@Reverse AS Reversed,@m AS MenuRows,@n AS PermissionRows;
    SELECT a.Code, c.Id,c.RoutePath,c.Redirect,c.CrudInfoId FROM @menus c JOIN @apps a ON a.Id=c.AppId ORDER BY c.Id;
    SELECT a.Code, c.Id,c.Verb,c.NewPath,c.CrudInfoId FROM @rights c JOIN @apps a ON a.Id=c.AppId ORDER BY c.Id;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
