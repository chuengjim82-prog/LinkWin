-- 从基础系统复制选项管理的功能定义及译文，不复制角色授权。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBase' THROW 52100, 'Run in LinkWinBase', 1;

BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @app int, @parent int, @source int, @root int, @menu int,
            @lt int, @old int, @new int, @sourceName int,
            @now datetime = GETUTCDATE(), @nic nvarchar(50) = N'BZSS.Options';
    SELECT @app = Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode = 'BZSS' AND IsDeleted = 0;
    SELECT @parent = Id FROM dbo.tb_Auth_AppsMenu WITH (UPDLOCK, HOLDLOCK)
    WHERE AppsId = @app AND MenuCode = 'bzss.settings' AND MenuType = 'dir' AND IsDeleted = 0;
    SELECT @source = m.Id, @root = m.CrudInfoId
    FROM dbo.tb_Auth_AppsMenu m
    JOIN dbo.tb_Auth_AppsInfo a ON a.Id = m.AppsId AND a.AppsCode = 'BASE' AND a.IsDeleted = 0
    WHERE m.RoutePath = '/basc/option' AND m.IsDeleted = 0;
    IF @parent IS NULL OR @root IS NULL THROW 52101, 'Missing option menu or settings directory', 1;

    SELECT @menu = Id FROM dbo.tb_Auth_AppsMenu
    WHERE AppsId = @app AND RoutePath = '/basc/option' AND IsDeleted = 0;
    IF @menu IS NULL
    BEGIN
        DECLARE @map TABLE (OldId int PRIMARY KEY, NewId int, OldName int, NewName int);
        INSERT @map (OldId, OldName)
        SELECT Id, NameLtId FROM dbo.tb_Auth_CrudInfo
        WHERE (Id = @root OR ParentId = @root) AND IsDeleted = 0
            AND CrudCode IN ('settings.options.view', 'settings.options.create', 'settings.options.edit', 'settings.options.delete');
        IF @@ROWCOUNT <> 4 THROW 52102, 'Unexpected option permissions', 1;
        IF EXISTS (SELECT 1 FROM dbo.tb_Auth_CrudInfo c LEFT JOIN dbo.tb_Auth_CrudItem i
            ON i.CrudInfoId = c.Id AND i.IsDeleted = 0
            WHERE c.AppsId = @app AND c.IsDeleted = 0 AND (c.CrudCode LIKE 'settings.options.%'
                OR i.ApiPath LIKE '/api/basc/option-kind%' OR i.ApiPath LIKE '/api/basc/option-item%'))
            THROW 52103, 'Option permissions already registered', 1;

        WHILE EXISTS (SELECT 1 FROM @map WHERE NewId IS NULL)
        BEGIN
            SELECT TOP (1) @old = OldId, @sourceName = OldName FROM @map
            WHERE NewId IS NULL ORDER BY CASE WHEN OldId = @root THEN 0 ELSE 1 END, OldId;
            INSERT dbo.tb_Basc_LangText (AreaId, TextCode, TextName, DefaultVal, SortIndex, IsDeleted, CreatorId, CreatorNic, CreateTime)
            SELECT AreaId, CONCAT('Pending.', NEWID()), TextName, DefaultVal, SortIndex, 0, 0, @nic, @now
            FROM dbo.tb_Basc_LangText WHERE Id = @sourceName AND IsDeleted = 0;
            IF @@ROWCOUNT <> 1 THROW 52104, 'Missing permission name', 1;
            SET @lt = SCOPE_IDENTITY();
            INSERT dbo.tb_Auth_CrudInfo (AppsId, ParentId, CrudCode, NameLtId, CrudType, DataInfoId, SortIndex, IsDeleted, CreatorId, CreatorNic, CreateTime)
            SELECT @app, CASE WHEN @old = @root THEN 0 ELSE (SELECT NewId FROM @map WHERE OldId = @root) END,
                   CrudCode, @lt, CrudType, 0, SortIndex, 0, 0, @nic, @now
            FROM dbo.tb_Auth_CrudInfo WHERE Id = @old;
            SET @new = SCOPE_IDENTITY();
            UPDATE @map SET NewId = @new, NewName = @lt WHERE OldId = @old;
            UPDATE dbo.tb_Basc_LangText SET TextCode = CONCAT('Name.', @new) WHERE Id = @lt;
        END;

        INSERT dbo.tb_Auth_CrudItem (ParentId, CrudInfoId, Method, Action, ApiPath, IsDeleted, CreatorId, CreatorNic, CreateTime)
        SELECT 0, m.NewId, i.Method, i.Action, i.ApiPath, 0, 0, @nic, @now
        FROM dbo.tb_Auth_CrudItem i JOIN @map m ON i.CrudInfoId = m.OldId
        WHERE i.IsDeleted = 0 AND i.ApiPath IN ('/api/basc/option-kind','/api/basc/option-item',
            '/api/basc/option-kind/{id}','/api/basc/option-item/{id}');
        IF @@ROWCOUNT <> 10 THROW 52105, 'Unexpected option routes', 1;

        SELECT @sourceName = NameLtId FROM dbo.tb_Auth_AppsMenu WHERE Id = @source;
        INSERT dbo.tb_Basc_LangText (AreaId, TextCode, TextName, DefaultVal, SortIndex, IsDeleted, CreatorId, CreatorNic, CreateTime)
        SELECT AreaId, CONCAT('Pending.', NEWID()), 'bzss.settings.options', DefaultVal, SortIndex, 0, 0, @nic, @now
        FROM dbo.tb_Basc_LangText WHERE Id = @sourceName AND IsDeleted = 0;
        IF @@ROWCOUNT <> 1 THROW 52106, 'Missing option menu name', 1;
        SET @lt = SCOPE_IDENTITY();
        INSERT dbo.tb_Auth_AppsMenu (AppsId, ParentId, CrudInfoId, MenuCode, MenuType, IconName, RoutePath, OpenType,
            SortIndex, IsHided, AllowAny, IsDeleted, CreatorId, CreatorNic, CreateTime, NameLtId)
        SELECT @app, @parent, (SELECT NewId FROM @map WHERE OldId = @root), 'bzss.settings.options',
            MenuType, IconName, RoutePath, OpenType, SortIndex, 0, 0, 0, 0, @nic, @now, @lt
        FROM dbo.tb_Auth_AppsMenu WHERE Id = @source;
        SET @menu = SCOPE_IDENTITY();
        UPDATE dbo.tb_Basc_LangText SET TextCode = CONCAT('Name.', @menu) WHERE Id = @lt;
        INSERT @map (OldId, OldName, NewName) VALUES (-1, @sourceName, @lt);
        INSERT dbo.tb_Basc_LangTextItem (LangTextId, LanguageId, LangTextVal, IsDeleted, CreatorId, CreatorNic, CreateTime)
        SELECT m.NewName, i.LanguageId, i.LangTextVal, 0, 0, @nic, @now
        FROM @map m JOIN dbo.tb_Basc_LangTextItem i ON i.LangTextId = m.OldName AND i.IsDeleted = 0;
    END;
    IF NOT EXISTS (SELECT 1 FROM dbo.tb_Auth_AppsMenu m JOIN dbo.tb_Auth_CrudInfo c ON c.Id = m.CrudInfoId
        WHERE m.Id = @menu AND m.ParentId = @parent AND m.AllowAny = 0 AND c.AppsId = @app
            AND c.CrudCode = 'settings.options.view' AND c.IsDeleted = 0)
        THROW 52107, 'Invalid option menu binding', 1;
    IF COL_LENGTH('dbo.tb_Auth_AppsMenu', 'NameLtCn') IS NOT NULL
        EXEC sys.sp_executesql N'UPDATE m SET NameLtCn = t.DefaultVal
            FROM dbo.tb_Auth_AppsMenu m JOIN dbo.tb_Basc_LangText t ON t.Id = m.NameLtId
            WHERE m.Id = @id AND m.NameLtCn IS NULL;', N'@id int', @menu;
    IF COL_LENGTH('dbo.tb_Auth_CrudInfo', 'NameLtCn') IS NOT NULL
        EXEC sys.sp_executesql N'UPDATE c SET NameLtCn = t.DefaultVal
            FROM dbo.tb_Auth_CrudInfo c JOIN dbo.tb_Basc_LangText t ON t.Id = c.NameLtId
            JOIN dbo.tb_Auth_AppsMenu m ON m.AppsId = c.AppsId AND (c.Id = m.CrudInfoId OR c.ParentId = m.CrudInfoId)
            WHERE m.Id = @id AND c.IsDeleted = 0 AND c.NameLtCn IS NULL;', N'@id int', @menu;
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK;
    THROW;
END CATCH;
