-- LinkWinBase 接口权限和页面路由一次性切换。默认只检查，停用旧版 API 后设置 @Apply = 1。
-- 回退需要先停新版，并确认当前为完整迁移后的状态，再同时设置 @Reverse = 1。
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET LOCK_TIMEOUT 10000;
IF DB_NAME() <> N'LinkWinBase' THROW 51601, 'Expected LinkWinBase', 1;
DECLARE @Apply bit = 0, @Reverse bit = 0;

-- 只匹配完整资源段。保留方法、动作、参数占位符和资源之后的业务路径。
DECLARE @api TABLE (OldPath varchar(160) PRIMARY KEY, NewPath varchar(160) UNIQUE NOT NULL);
INSERT @api VALUES
    ('/api/auth/apps-infos', '/api/auth/apps-info'),
    ('/api/auth/apps-menus', '/api/auth/apps-menu'),
    ('/api/auth/crud-infos', '/api/auth/crud-info'),
    ('/api/auth/crud-items', '/api/auth/crud-item'),
    ('/api/auth/crud-roles', '/api/auth/crud-role'),
    ('/api/auth/data-infos', '/api/auth/data-info'),
    ('/api/auth/data-roles', '/api/auth/data-role'),
    ('/api/auth/users', '/api/auth/user'),
    ('/api/basc/cities', '/api/basc/city'),
    ('/api/basc/codexs', '/api/basc/codex'),
    ('/api/basc/companies', '/api/basc/company'),
    ('/api/basc/countries', '/api/basc/country'),
    ('/api/basc/currencies', '/api/basc/currency'),
    ('/api/basc/option-items', '/api/basc/option-item'),
    ('/api/basc/option-kinds', '/api/basc/option-kind'),
    ('/api/basc/options', '/api/basc/option'),
    ('/api/basc/parameters', '/api/basc/parameter'),
    ('/api/finscg/bj-infos', '/api/finscg/bj-info'),
    ('/api/finscg/bj-items', '/api/finscg/bj-item'),
    ('/api/finscg/bj-tpl-infos', '/api/finscg/bj-tpl-info'),
    ('/api/finscg/bj-tpl-items', '/api/finscg/bj-tpl-item'),
    ('/api/finsxs/bj-infos', '/api/finsxs/bj-info'),
    ('/api/finsxs/bj-items', '/api/finsxs/bj-item'),
    ('/api/finsxs/bj-tpl-infos', '/api/finsxs/bj-tpl-info'),
    ('/api/finsxs/bj-tpl-items', '/api/finsxs/bj-tpl-item'),
    ('/api/sea-orders', '/api/sea-order'),
    ('/api/file/buckets', '/api/file/bucket'),
    ('/api/file/areas', '/api/file/area'),
    ('/api/file/files', '/api/file/file'),
    ('/api/file/uploads', '/api/file/upload');
DECLARE @pages TABLE (OldPath varchar(160) PRIMARY KEY, NewPath varchar(160) UNIQUE NOT NULL);
INSERT @pages VALUES
    ('/auth/apps-infos', '/auth/apps-info'),
    ('/auth/apps-menus', '/auth/apps-menu'),
    ('/auth/crud-infos', '/auth/crud-info'),
    ('/auth/crud-roles', '/auth/crud-role'),
    ('/auth/data-infos', '/auth/data-info'),
    ('/auth/data-roles', '/auth/data-role'),
    ('/auth/users', '/auth/user'),
    ('/basc/cities', '/basc/city'),
    ('/basc/companies', '/basc/company'),
    ('/basc/countries', '/basc/country'),
    ('/basc/currencies', '/basc/currency'),
    ('/basc/options', '/basc/option'),
    ('/basc/parameters', '/basc/parameter'),
    ('/file/areas', '/file/area'),
    ('/file/buckets', '/file/bucket'),
    ('/file/files', '/file/file'),
    ('/bj-quotes', '/bj-quote'),
    ('/bj-templates', '/bj-template'),
    ('/cg-bj-quotes', '/cg-bj-quote'),
    ('/cg-bj-templates', '/cg-bj-template'),
    ('/cities', '/city'),
    ('/companies', '/company'),
    ('/countries', '/country'),
    ('/currencies', '/currency'),
    ('/sea-orders', '/sea-order');
IF @Reverse = 1
BEGIN
    UPDATE @api SET OldPath = NewPath, NewPath = OldPath;
    UPDATE @pages SET OldPath = NewPath, NewPath = OldPath;
END;

BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock = sys.sp_getapplock @Resource='LinkWin.LanguageAdmin', @LockMode='Exclusive',
        @LockOwner='Transaction', @LockTimeout=10000;
    IF @lock < 0 THROW 51602, 'Language configuration busy', 1;

    DECLARE @apps TABLE (Id int PRIMARY KEY, Code varchar(20) UNIQUE NOT NULL);
    INSERT @apps SELECT Id, AppsCode FROM dbo.tb_Auth_AppsInfo WITH (HOLDLOCK)
    WHERE AppsCode IN ('BASE','BZSS') AND IsDeleted=0;
    IF (SELECT COUNT(*) FROM @apps) <> 2 THROW 51603, 'Check BASE and BZSS', 1;

    DECLARE @rights TABLE (Id int PRIMARY KEY, AppId int NOT NULL, Verb varchar(20) NOT NULL,
        OldPath varchar(500) NOT NULL, NewPath varchar(500) NOT NULL);
    INSERT @rights
    SELECT i.Id, f.AppsId, i.Method, i.ApiPath,
           STUFF(i.ApiPath, 1, LEN(p.OldPath), p.NewPath)
    FROM dbo.tb_Auth_CrudItem i WITH (UPDLOCK,HOLDLOCK)
    JOIN dbo.tb_Auth_CrudInfo f WITH (HOLDLOCK) ON f.Id=i.CrudInfoId AND f.IsDeleted=0
    JOIN @apps a ON a.Id=f.AppsId
    JOIN @api p ON i.ApiPath=p.OldPath OR i.ApiPath LIKE p.OldPath+'/%'
    WHERE i.IsDeleted=0;

    IF EXISTS (
        SELECT 1 FROM @rights r
        JOIN dbo.tb_Auth_CrudInfo f ON f.AppsId=r.AppId AND f.IsDeleted=0
        JOIN dbo.tb_Auth_CrudItem i ON i.CrudInfoId=f.Id AND i.IsDeleted=0
            AND i.Method=r.Verb AND i.ApiPath=r.NewPath AND i.Id<>r.Id
    ) THROW 51604, 'Duplicate method and API path in the same app', 1;

    DECLARE @menus TABLE (Id int PRIMARY KEY, AppId int NOT NULL, RoutePath nvarchar(500), Redirect nvarchar(500));
    INSERT @menus
    SELECT m.Id,m.AppsId,COALESCE(p.NewPath,m.RoutePath),COALESCE(d.NewPath,m.Redirect)
    FROM dbo.tb_Auth_AppsMenu m WITH (UPDLOCK,HOLDLOCK)
    JOIN @apps a ON a.Id=m.AppsId
    LEFT JOIN @pages p ON p.OldPath=m.RoutePath
    LEFT JOIN @pages d ON d.OldPath=m.Redirect
    WHERE m.IsDeleted=0 AND (p.OldPath IS NOT NULL OR d.OldPath IS NOT NULL);
    IF EXISTS (
        SELECT 1 FROM @menus x JOIN dbo.tb_Auth_AppsMenu m ON m.AppsId=x.AppId
        AND m.RoutePath=x.RoutePath AND m.Id<>x.Id AND m.IsDeleted=0
    ) THROW 51605, 'Duplicate menu route in the same app', 1;

    DECLARE @from varchar(160),@to varchar(160);
    SELECT @from=OldPath,@to=NewPath FROM @api WHERE OldPath IN ('/api/basc/companies','/api/basc/company');
    DECLARE @hints TABLE (Id int PRIMARY KEY);
    INSERT @hints SELECT t.Id FROM dbo.tb_Basc_LangText t
    JOIN dbo.tb_Basc_LangArea a ON a.Id=t.AreaId AND a.IsDeleted=0
    WHERE a.AreaCode='Page.CrudItem' AND t.TextCode='PathHint' AND t.IsDeleted=0;

    DECLARE @n int=(SELECT COUNT(*) FROM @rights), @m int=(SELECT COUNT(*) FROM @menus), @texts int=0;
    IF @Apply=1
    BEGIN
        UPDATE i SET ApiPath=r.NewPath FROM dbo.tb_Auth_CrudItem i JOIN @rights r ON r.Id=i.Id
        WHERE i.ApiPath=r.OldPath AND i.IsDeleted=0;
        IF @@ROWCOUNT<>@n THROW 51606, 'API permission count changed', 1;
        UPDATE m SET RoutePath=x.RoutePath, Redirect=x.Redirect FROM dbo.tb_Auth_AppsMenu m JOIN @menus x ON x.Id=m.Id
        WHERE m.IsDeleted=0;
        IF @@ROWCOUNT<>@m THROW 51607, 'Menu count changed', 1;
        UPDATE t SET DefaultVal=REPLACE(t.DefaultVal,@from,@to)
        FROM dbo.tb_Basc_LangText t JOIN @hints h ON h.Id=t.Id WHERE CHARINDEX(@from+'/',t.DefaultVal)>0;
        SET @texts=@@ROWCOUNT;
        UPDATE l SET LangTextVal=REPLACE(l.LangTextVal,@from,@to)
        FROM dbo.tb_Basc_LangTextItem l JOIN @hints h ON h.Id=l.LangTextId
        WHERE l.IsDeleted=0 AND CHARINDEX(@from+'/',l.LangTextVal)>0;
        SET @texts+=@@ROWCOUNT;
        IF EXISTS (SELECT 1 FROM @rights r JOIN dbo.tb_Auth_CrudItem i ON i.Id=r.Id WHERE i.ApiPath<>r.NewPath)
            OR EXISTS (SELECT 1 FROM @menus x JOIN dbo.tb_Auth_AppsMenu m ON m.Id=x.Id
                WHERE ISNULL(m.RoutePath,'')<>ISNULL(x.RoutePath,'') OR ISNULL(m.Redirect,'')<>ISNULL(x.Redirect,''))
            THROW 51608, 'Post-migration path check failed', 1;
    END;
    COMMIT;
    SELECT @Apply AS Applied, @Reverse AS Reversed, @n AS ApiPaths, @m AS MenuPaths, @texts AS HintTexts;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
