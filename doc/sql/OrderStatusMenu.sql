-- 在 LinkWinBase 部署业务系统菜单，重复执行保留已有授权和排序。
IF DB_NAME() <> N'LinkWinBase' THROW 51000, 'Expected LinkWinBase', 1;
SET XACT_ABORT ON;
BEGIN TRAN;
DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0);
DECLARE @parent int=(SELECT Id FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
    WHERE AppsId=@app AND ParentId=0 AND MenuType='dir' AND MenuCode='bzss.settings' AND IsDeleted=0);
IF @parent IS NULL THROW 51001,'Missing BZSS settings directory',1;
IF NOT EXISTS (SELECT 1 FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
    WHERE AppsId=@app AND IsDeleted=0 AND (MenuCode='bzss.order-statuses' OR RoutePath='/order-statuses' OR (ParentId=@parent AND MenuName=N'订单状态')))
BEGIN
    INSERT dbo.tb_Auth_AppsMenu
        (AppsId,ParentId,MenuCode,MenuName,MenuType,IconName,RoutePath,SortIndex,
         OpenType,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT @app,@parent,'bzss.order-statuses',N'订单状态','menu','FileDoneOutlined','/order-statuses',
        COALESCE(MAX(SortIndex),0)+1,0,0,0,0,0,'seed',SYSUTCDATETIME()
    FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND ParentId=@parent AND IsDeleted=0;
END;
IF NOT EXISTS (SELECT 1 FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND ParentId=@parent
    AND MenuCode='bzss.order-statuses' AND MenuName=N'订单状态' AND RoutePath='/order-statuses'
    AND MenuType='menu' AND IsDeleted=0 AND IsHided=0)
    THROW 51002,'Conflicting order status menu',1;
COMMIT;
