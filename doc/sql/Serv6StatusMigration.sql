-- 在 LinkWinBzss 执行。默认仅预检，停旧 Bzss 后设 @Apply=1，完成后同步发布业务前端和 Bzss。
-- 从已合并基础服务关联的 Serv5Status 升级。保留表、视图、菜单、授权和语言资源的 ID。
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET LOCK_TIMEOUT 10000;
IF DB_NAME() <> N'LinkWinBzss' THROW 51600, 'Expected LinkWinBzss', 1;
DECLARE @Apply bit = 0;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock=LinkWinBase.sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',
        @LockMode='Exclusive', @LockOwner='Transaction', @LockTimeout=10000;
    IF @lock<0 THROW 51601, 'Language configuration busy', 1;

    DECLARE @oldTable int=OBJECT_ID('dbo.tb_Base_Serv5Status','U'),
        @newTable int=OBJECT_ID('dbo.tb_Base_Serv6Status','U'),
        @oldView int=OBJECT_ID('dbo.vw_Base_Serv5Status','V'),
        @newView int=OBJECT_ID('dbo.vw_Base_Serv6Status','V'),
        @cost int=OBJECT_ID('dbo.vw_Base_Serv4ItemCost','V');
    IF NOT ((@oldTable IS NOT NULL AND @oldView IS NOT NULL AND OBJECT_ID('dbo.tb_Base_Serv6Status') IS NULL
                AND OBJECT_ID('dbo.vw_Base_Serv6Status') IS NULL AND COL_LENGTH('dbo.tb_Base_Serv5Status','ServItemId') IS NOT NULL)
         OR (@newTable IS NOT NULL AND @newView IS NOT NULL AND OBJECT_ID('dbo.tb_Base_Serv5Status') IS NULL
                AND OBJECT_ID('dbo.vw_Base_Serv5Status') IS NULL))
        THROW 51602, 'Missing, conflicting or partially renamed status objects', 1;
    DECLARE @tableId int=COALESCE(@oldTable,@newTable), @viewId int=COALESCE(@oldView,@newView);
    IF EXISTS (SELECT 1 FROM sys.sql_modules WHERE definition LIKE '%Serv5Status%'
        AND object_id<>@viewId AND (@cost IS NULL OR object_id<>@cost))
        OR EXISTS (SELECT 1 FROM sys.synonyms WHERE base_object_name LIKE '%Serv5Status%')
        THROW 51603, 'Unexpected dependency on Serv5Status', 1;

    -- 只替换原视图名和引用的表名，保留原有的关联、字段与过滤规则。
    DECLARE @views TABLE (Id int PRIMARY KEY, Body nvarchar(max));
    INSERT @views SELECT object_id,definition FROM sys.sql_modules
        WHERE object_id IN (@viewId,@cost) AND definition LIKE '%tb_Base_Serv5Status%';
    IF @oldTable IS NOT NULL AND NOT EXISTS (SELECT 1 FROM @views WHERE Id=@viewId AND Body LIKE '%vw_Base_Serv5Status%')
        THROW 51604, 'Unexpected status view definition', 1;
    IF EXISTS (SELECT 1 FROM @views WHERE CHARINDEX('VIEW',UPPER(Body))=0
        OR LTRIM(UPPER(Body)) NOT LIKE 'CREATE%VIEW%' AND LTRIM(UPPER(Body)) NOT LIKE 'ALTER%VIEW%')
        THROW 51605, 'Check view definition headers', 1;

    DECLARE @app int=(SELECT Id FROM LinkWinBase.dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0),
        @page varchar(80)='/base/serv6-status', @api varchar(80)='/api/base/serv6-status';
    DECLARE @menu int=(SELECT Id FROM LinkWinBase.dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=@app AND IsDeleted=0 AND (MenuCode IN ('bzss.serv5-statuses','bzss.serv6-statuses')
            OR RoutePath IN ('/base/serv5-status',@page)));
    IF NOT EXISTS (SELECT 1 FROM LinkWinBase.dbo.tb_Auth_AppsMenu m
        JOIN LinkWinBase.dbo.tb_Auth_CrudInfo c ON c.Id=m.CrudInfoId AND c.AppsId=@app AND c.IsDeleted=0
        WHERE m.Id=@menu AND c.CrudCode='service-status.view' AND m.MenuCode IN ('bzss.serv5-statuses','bzss.serv6-statuses')
            AND m.RoutePath IN ('/base/serv5-status',@page))
        THROW 51606, 'Check status menu and permission binding', 1;

    DECLARE @routes TABLE (Code varchar(50),Verb varchar(10),Suffix varchar(10), PRIMARY KEY(Verb,Suffix));
    INSERT @routes VALUES ('service-status.view','GET',''), ('service-status.view','GET','/{id}'),
        ('service-status.create','POST',''), ('service-status.edit','PUT','/{id}'), ('service-status.delete','DELETE','/{id}');
    DECLARE @items TABLE (Id int PRIMARY KEY, Code varchar(50), Verb varchar(10), Suffix varchar(80), UNIQUE(Verb,Suffix));
    INSERT @items
    SELECT i.Id,c.CrudCode,i.Method,SUBSTRING(i.ApiPath,LEN(@api)+1,80)
    FROM LinkWinBase.dbo.tb_Auth_CrudItem i WITH(UPDLOCK,HOLDLOCK)
    JOIN LinkWinBase.dbo.tb_Auth_CrudInfo c ON c.Id=i.CrudInfoId AND c.AppsId=@app AND c.IsDeleted=0
    WHERE i.IsDeleted=0 AND i.ApiPath IN ('/api/base/serv5-status','/api/base/serv5-status/{id}',@api,@api+'/{id}');
    IF (SELECT COUNT(*) FROM @items)<>5 OR EXISTS(SELECT * FROM @routes EXCEPT SELECT Code,Verb,Suffix FROM @items)
        THROW 51607, 'Check status API permissions', 1;

    DECLARE @area int=(SELECT Id FROM LinkWinBase.dbo.tb_Basc_LangArea WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=@app AND AreaCode IN ('Base.Serv5Status','Base.Serv6Status') AND IsDeleted=0),
        @ui int=(SELECT Id FROM LinkWinBase.dbo.tb_Basc_LangArea WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=0 AND AreaCode IN ('Page.OrderStatus','Page.Serv6Status') AND IsDeleted=0),
        @form int=(SELECT t.Id FROM LinkWinBase.dbo.tb_Basc_LangText t WITH(UPDLOCK,HOLDLOCK)
        JOIN LinkWinBase.dbo.tb_Basc_LangArea a ON a.Id=t.AreaId AND a.AppsId=0 AND a.AreaCode='Common.Form' AND a.IsDeleted=0
        WHERE t.TextCode IN ('OrderStatus','Serv6Status') AND t.IsDeleted=0);
    IF NOT EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangArea WHERE Id=@area AND AreaType=3)
        OR EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangArea WHERE Id=@ui AND AreaType<>1)
        THROW 51608, 'Check status language areas', 1;

    -- 菜单优先读取 NameLtId。早期版本另在 Common.Menu 按菜单编码保存备用文案。
    DECLARE @fallback int=(
        SELECT TOP (1) t.Id FROM LinkWinBase.dbo.tb_Basc_LangText t WITH(UPDLOCK,HOLDLOCK)
        JOIN LinkWinBase.dbo.tb_Basc_LangArea a ON a.Id=t.AreaId
        WHERE a.AppsId=@app AND a.AreaCode='Common.Menu' AND a.IsDeleted=0 AND t.IsDeleted=0
            AND t.TextCode IN ('bzss.serv6-statuses','bzss.serv5-statuses','bzss.order-statuses')
        ORDER BY CASE t.TextCode WHEN 'bzss.serv6-statuses' THEN 1 WHEN 'bzss.serv5-statuses' THEN 2 ELSE 3 END);
    IF EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Auth_AppsMenu m JOIN LinkWinBase.dbo.tb_Basc_LangText t ON t.Id=@fallback
        WHERE m.AppsId=@app AND m.IsDeleted=0 AND m.Id<>@menu AND (m.MenuCode=t.TextCode OR m.NameLtId=t.Id))
        THROW 51612, 'Status fallback still belongs to another menu', 1;

    SELECT @tableId AS TableId, @viewId AS ViewId, @menu AS MenuId, @area AS DataAreaId,
        @ui AS PageAreaId, @form AS TitleId, @fallback AS FallbackId, (SELECT COUNT(*) FROM @views) AS ViewsToUpdate,
        (SELECT COUNT(*) FROM LinkWinBase.dbo.tb_Auth_CrudItem i JOIN @items x ON i.Id=x.Id
            WHERE i.ApiPath<>@api+x.Suffix) AS RoutesToUpdate;
    IF @Apply=0
    BEGIN
        COMMIT;
        RETURN;
    END;

    IF @oldTable IS NOT NULL
    BEGIN
        EXEC sys.sp_rename N'dbo.tb_Base_Serv5Status',N'tb_Base_Serv6Status',N'OBJECT';
        EXEC sys.sp_rename N'dbo.vw_Base_Serv5Status',N'vw_Base_Serv6Status',N'OBJECT';
        -- 重命名主键约束时 SQL Server 同步更新其索引。
        DECLARE @names TABLE (OldName nvarchar(500), NewName sysname, Kind varchar(10));
        INSERT @names
        SELECT N'dbo.'+QUOTENAME(name),REPLACE(REPLACE(name COLLATE Latin1_General_BIN2,'Serv5Status','Serv6Status'),
            'SERV5STATUS','SERV6STATUS'),'OBJECT'
        FROM sys.objects WHERE parent_object_id=@tableId AND type IN ('PK','D','C','UQ') AND name LIKE '%Serv5Status%'
        UNION ALL
        SELECT N'dbo.tb_Base_Serv6Status.'+QUOTENAME(name),REPLACE(name,'Serv5Status','Serv6Status'),'INDEX'
        FROM sys.indexes WHERE object_id=@tableId AND is_primary_key=0 AND is_unique_constraint=0 AND name LIKE '%Serv5Status%';
        DECLARE @src nvarchar(500),@dest sysname,@kind varchar(10);
        WHILE EXISTS(SELECT 1 FROM @names)
        BEGIN
            SELECT TOP(1) @src=OldName,@dest=NewName,@kind=Kind FROM @names;
            EXEC sys.sp_rename @src,@dest,@kind;
            DELETE @names WHERE OldName=@src;
        END;
    END;
    DECLARE @id int,@sql nvarchar(max);
    WHILE EXISTS(SELECT 1 FROM @views)
    BEGIN
        SELECT TOP(1) @id=Id,@sql=Body FROM @views;
        SET @sql=STUFF(@sql,1,CHARINDEX('VIEW',UPPER(@sql))-1,N'ALTER ');
        SET @sql=REPLACE(REPLACE(@sql,N'vw_Base_Serv5Status',N'vw_Base_Serv6Status'),N'tb_Base_Serv5Status',N'tb_Base_Serv6Status');
        EXEC sys.sp_executesql @sql;
        DELETE @views WHERE Id=@id;
    END;

    UPDATE LinkWinBase.dbo.tb_Auth_AppsMenu SET RoutePath=@page,MenuCode='bzss.serv6-statuses'
        WHERE Id=@menu AND (RoutePath<>@page OR MenuCode<>'bzss.serv6-statuses');
    UPDATE LinkWinBase.dbo.tb_Auth_AppsMenu SET Redirect=@page
        WHERE AppsId=@app AND IsDeleted=0 AND Redirect='/base/serv5-status';
    UPDATE i SET ApiPath=@api+x.Suffix FROM LinkWinBase.dbo.tb_Auth_CrudItem i JOIN @items x ON x.Id=i.Id
        WHERE i.ApiPath<>@api+x.Suffix;

    UPDATE LinkWinBase.dbo.tb_Basc_LangArea SET AreaCode='Base.Serv6Status' WHERE Id=@area AND AreaCode='Base.Serv5Status';
    UPDATE LinkWinBase.dbo.tb_Basc_LangArea SET AreaCode='Page.Serv6Status' WHERE Id=@ui AND AreaCode='Page.OrderStatus';
    UPDATE LinkWinBase.dbo.tb_Basc_LangText SET TextCode='Serv6Status',
        TextName=CASE WHEN TextName='OrderStatus' THEN 'Serv6Status' ELSE TextName END
        WHERE Id=@form AND TextCode='OrderStatus';
    UPDATE t SET TextName='bzss.serv6-statuses'
        FROM LinkWinBase.dbo.tb_Basc_LangText t JOIN LinkWinBase.dbo.tb_Auth_AppsMenu m ON m.NameLtId=t.Id
        WHERE m.Id=@menu AND t.TextName='bzss.serv5-statuses' AND t.IsDeleted=0;
    -- 仅替换原版默认文案，自定义名称和翻译保留。
    UPDATE LinkWinBase.dbo.tb_Basc_LangText
        SET TextCode='bzss.serv6-statuses',
            TextName=CASE WHEN TextName=N'订单状态' THEN N'业务状态定义' ELSE TextName END,
            DefaultVal=CASE WHEN DefaultVal=N'订单状态' THEN N'业务状态定义' ELSE DefaultVal END
        WHERE Id=@fallback AND TextCode IN ('bzss.serv5-statuses','bzss.order-statuses');
    IF @@ROWCOUNT=1
        UPDATE i SET LangTextVal=s.NewVal
        FROM LinkWinBase.dbo.tb_Basc_LangTextItem i
        JOIN LinkWinBase.dbo.tb_Basc_Language l ON l.Id=i.LanguageId
        JOIN (VALUES ('zh',N'订单状态',N'业务状态定义'),('en',N'Order Statuses',N'Business Status Definitions'),
            ('ar',N'حالات الطلبات',N'تعريفات حالات الأعمال')) s(LangCode,OldVal,NewVal)
            ON s.LangCode=l.LangCode AND i.LangTextVal=s.OldVal
        WHERE i.LangTextId=@fallback AND i.IsDeleted=0;

    IF ISNULL(OBJECT_ID('dbo.tb_Base_Serv6Status','U'),-1)<>@tableId OR ISNULL(OBJECT_ID('dbo.vw_Base_Serv6Status','V'),-1)<>@viewId
        OR EXISTS(SELECT 1 FROM sys.sql_modules WHERE definition LIKE '%Serv5Status%')
        THROW 51609, 'Unexpected status objects after rename', 1;
    EXEC sys.sp_executesql N'IF (SELECT COUNT_BIG(*) FROM dbo.vw_Base_Serv6Status)<>(SELECT COUNT_BIG(*) FROM dbo.tb_Base_Serv6Status)
        THROW 51610, ''Status view mismatch'', 1;';
    IF @cost IS NOT NULL EXEC sys.sp_executesql N'SELECT TOP (0) Id FROM dbo.vw_Base_Serv4ItemCost;';
    IF (SELECT COUNT(*) FROM LinkWinBase.dbo.tb_Auth_CrudItem i JOIN @items x ON x.Id=i.Id WHERE i.ApiPath=@api+x.Suffix)<>5
        THROW 51611, 'Status permissions mismatch', 1;
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
