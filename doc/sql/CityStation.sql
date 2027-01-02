USE LinkWinBase;
SET XACT_ABORT ON;
SET NOCOUNT ON;

BEGIN TRANSACTION;

DECLARE @app int = (SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode = 'BZSS' AND IsDeleted = 0);
IF @app IS NULL OR OBJECT_ID(N'LinkWinBzss.dbo.tb_Base_CityStation', N'U') IS NULL
    THROW 51000, N'请先确认业务应用和城市站点表已就绪', 1;

-- 与城市信息共用管理权限。city.lookup 仅用于引用城市，不授予站点查询权。
DECLARE @routes TABLE (CrudCode varchar(50), Verb varchar(10), Act varchar(20), ApiPath varchar(100));
INSERT @routes VALUES
    ('city.view',   'GET',    'query',  '/api/base/city-station'),
    ('city.view',   'GET',    'query',  '/api/base/city-station/{id}'),
    ('city.create', 'POST',   'create', '/api/base/city-station'),
    ('city.edit',   'PUT',    'edit',   '/api/base/city-station/{id}'),
    ('city.delete', 'DELETE', 'delete', '/api/base/city-station/{id}');

INSERT dbo.tb_Auth_CrudItem
    (CrudInfoId, ParentId, Method, [Action], ApiPath, IsDeleted, CreatorId, CreatorNic, CreateTime)
SELECT f.Id, 0, r.Verb, r.Act, r.ApiPath, 0, 0, 'System', SYSUTCDATETIME()
FROM @routes r
JOIN dbo.tb_Auth_CrudInfo f ON f.AppsId = @app AND f.CrudCode = r.CrudCode AND f.IsDeleted = 0
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.tb_Auth_CrudItem i WITH (UPDLOCK, HOLDLOCK)
    WHERE i.CrudInfoId = f.Id AND i.Method = r.Verb AND i.ApiPath = r.ApiPath AND i.IsDeleted = 0
);

IF EXISTS (
    SELECT 1 FROM @routes r
    LEFT JOIN (
        SELECT f.CrudCode, i.Method, i.ApiPath, i.[Action]
        FROM dbo.tb_Auth_CrudItem i
        JOIN dbo.tb_Auth_CrudInfo f ON f.Id = i.CrudInfoId AND f.AppsId = @app AND f.IsDeleted = 0
        WHERE i.IsDeleted = 0
    ) m ON m.Method = r.Verb AND m.ApiPath = r.ApiPath
    GROUP BY r.Verb, r.ApiPath, r.CrudCode, r.Act
    HAVING COUNT(m.CrudCode) <> 1 OR MAX(m.CrudCode) <> r.CrudCode OR MAX(m.[Action]) <> r.Act
)
    THROW 51001, N'城市权限缺失或存在冲突，已取消迁移', 1;

IF NOT EXISTS (
    SELECT 1 FROM dbo.tb_Basc_LangArea WITH (UPDLOCK, HOLDLOCK)
    WHERE AppsId = @app AND AreaCode = 'Base.CityStation' AND IsDeleted = 0
)
    INSERT dbo.tb_Basc_LangArea
        (AppsId, ParentId, AreaType, AreaCode, AreaName, SortIndex, IsDeleted, CreatorId, CreatorNic, CreateTime)
    VALUES (@app, 0, 3, 'Base.CityStation', N'城市站点', 0, 0, 0, 'System', SYSUTCDATETIME());

IF (SELECT COUNT(*) FROM dbo.tb_Basc_LangArea
    WHERE AppsId = @app AND AreaCode = 'Base.CityStation' AND AreaType = 3 AND IsDeleted = 0) <> 1
    THROW 51002, N'站点名称语言区域配置异常', 1;

COMMIT TRANSACTION;
