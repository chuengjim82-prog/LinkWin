-- LinkWinBase 业务系统菜单。可重复执行，无需变更订单库。
IF DB_NAME() <> N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
SET XACT_ABORT ON;
BEGIN TRAN;
DECLARE @app bigint=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0);
IF @app IS NULL THROW 51001,'Missing BZSS app',1;
DECLARE @parent bigint, @child bigint, @matches int;
SELECT @parent=MIN(Id), @matches=COUNT(*)
FROM dbo.tb_Auth_CrudMenu WITH(UPDLOCK,HOLDLOCK)
WHERE AppsId=@app AND IsDeleted=0
  AND (MenuCode='bzss.orders' OR (ParentId=0 AND MenuName=N'订单管理'));
IF @matches>1 THROW 51002,'Duplicate order directories',1;
IF @parent IS NULL
BEGIN
    INSERT dbo.tb_Auth_CrudMenu
        (AppsId,ParentId,MenuCode,MenuName,MenuType,IconName,RoutePath,SortIndex,
         OpenType,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT @app,0,'bzss.orders',N'订单管理','dir','FileTextOutlined','',
        COALESCE(MAX(SortIndex),0)+1,0,0,1,0,0,'seed',SYSUTCDATETIME()
    FROM dbo.tb_Auth_CrudMenu WHERE AppsId=@app AND ParentId=0 AND IsDeleted=0;
    SET @parent=SCOPE_IDENTITY();
END;
IF NOT EXISTS (SELECT 1 FROM dbo.tb_Auth_CrudMenu WHERE Id=@parent
    AND ParentId=0 AND MenuType='dir' AND MenuName=N'订单管理')
    THROW 51003,'Conflicting order directory',1;

SELECT @child=MIN(Id), @matches=COUNT(*)
FROM dbo.tb_Auth_CrudMenu WITH(UPDLOCK,HOLDLOCK)
WHERE AppsId=@app AND IsDeleted=0 AND (MenuCode='bzss.sea-orders' OR RoutePath='/sea-orders');
IF @matches>1 THROW 51004,'Duplicate sea order menus',1;
IF @child IS NULL
BEGIN
    INSERT dbo.tb_Auth_CrudMenu
        (AppsId,ParentId,MenuCode,MenuName,MenuType,IconName,RoutePath,SortIndex,
         OpenType,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT @app,@parent,'bzss.sea-orders',N'海运订单','menu','ContainerOutlined','/sea-orders',
        COALESCE(MAX(SortIndex),0)+1,0,0,1,0,0,'seed',SYSUTCDATETIME()
    FROM dbo.tb_Auth_CrudMenu WHERE AppsId=@app AND ParentId=@parent AND IsDeleted=0;
END
ELSE
BEGIN
    -- 迁移旧版一级菜单，保留原菜单 ID 和授权关系。
    IF NOT EXISTS (SELECT 1 FROM dbo.tb_Auth_CrudMenu WHERE Id=@child
        AND MenuType='menu' AND RoutePath='/sea-orders')
        THROW 51005,'Conflicting sea order menu',1;
    UPDATE dbo.tb_Auth_CrudMenu SET ParentId=@parent, MenuName=N'海运订单',
        SortIndex=CASE WHEN ParentId=@parent THEN SortIndex ELSE
            (SELECT COALESCE(MAX(SortIndex),0)+1 FROM dbo.tb_Auth_CrudMenu
             WHERE AppsId=@app AND ParentId=@parent AND IsDeleted=0) END
    WHERE Id=@child AND (ParentId<>@parent OR MenuName<>N'海运订单');
END;
COMMIT;
