-- 在 LinkWinBase 执行。默认预检，停止旧版 Bzss 后设为 1，再启动新版。
-- 只更改 BZSS 的权限路径，保留功能、角色、菜单及权限明细主键。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBase' THROW 51710, 'Expected LinkWinBase', 1;
DECLARE @Apply bit = 0;

DECLARE @expected TABLE (
    Verb varchar(10), Suffix varchar(60), CrudCode varchar(50),
    PRIMARY KEY(Verb, Suffix)
);
INSERT @expected VALUES
('GET',    'fee-item',                'fee-item.lookup'),
('GET',    'fee-item/{id}',           'fee.view'),
('POST',   'fee-item',                'fee.create'),
('PUT',    'fee-item/{id}',           'fee.edit'),
('DELETE', 'fee-item/{id}',           'fee.delete'),
('GET',    'fee-unit',                'fee.view'),
('GET',    'fee-unit/{id}',           'fee.view'),
('POST',   'fee-unit',                'fee.create'),
('PUT',    'fee-unit/{id}',           'fee.edit'),
('DELETE', 'fee-unit/{id}',           'fee.delete'),
('GET',    'fee-item-x',              'fee-link.view'),
('GET',    'fee-item-x/{id}',         'fee-link.view'),
('POST',   'fee-item-x',              'fee-link.create'),
('POST',   'fee-item-x/batch',        'fee-link.create'),
('PUT',    'fee-item-x/{id}',         'fee-link.edit'),
('DELETE', 'fee-item-x/{id}',         'fee-link.delete'),
('GET',    'fee-item-x-view',         'fee-item-x-view.lookup'),
('GET',    'fee-item-x-view/{id}',    'fee-link.view'),
('GET',    'fee-item-x-view/choices', 'fee-link.view');

BEGIN TRY
    BEGIN TRAN;
    DECLARE @app int = (SELECT Id FROM dbo.tb_Auth_AppsInfo WITH (HOLDLOCK)
                        WHERE AppsCode='BZSS' AND IsDeleted=0);
    IF @app IS NULL THROW 51711, 'Missing BZSS', 1;

    DECLARE @matched TABLE (
        Id int PRIMARY KEY, Verb varchar(10), Suffix varchar(60),
        ActualCode varchar(100), ExpectedCode varchar(50), IsOld bit,
        UNIQUE(Verb, Suffix)
    );
    INSERT @matched
    SELECT i.Id, e.Verb, e.Suffix, f.CrudCode, e.CrudCode, IIF(i.ApiPath='/api/base/'+e.Suffix,1,0)
    FROM @expected e
    JOIN dbo.tb_Auth_CrudItem i WITH (UPDLOCK,HOLDLOCK) ON i.Method=e.Verb AND i.IsDeleted=0
        AND i.ApiPath IN ('/api/base/'+e.Suffix, '/api/finis/'+e.Suffix)
    JOIN dbo.tb_Auth_CrudInfo f WITH (HOLDLOCK) ON f.Id=i.CrudInfoId AND f.AppsId=@app AND f.IsDeleted=0;

    IF (SELECT COUNT(*) FROM @matched)<>(SELECT COUNT(*) FROM @expected)
        OR EXISTS (SELECT 1 FROM @matched WHERE ActualCode IS NULL OR ActualCode<>ExpectedCode)
        THROW 51712, 'Missing or mismatched BZSS fee permissions', 1;

    DECLARE @pending int = (SELECT COUNT(*) FROM @matched WHERE IsOld=1);
    IF @Apply=1 AND @pending>0
    BEGIN
        UPDATE i SET ApiPath='/api/finis/'+m.Suffix
        FROM dbo.tb_Auth_CrudItem i JOIN @matched m ON m.Id=i.Id
        WHERE m.IsOld=1 AND i.ApiPath='/api/base/'+m.Suffix;
        IF @@ROWCOUNT<>@pending THROW 51713, 'Unexpected fee permission update count', 1;
    END;
    COMMIT;
    SELECT @pending AS PendingBefore, IIF(@Apply=1,@pending,0) AS Updated;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
