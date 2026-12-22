SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBase' THROW 51000, 'Expected LinkWinBase', 1;
BEGIN TRANSACTION;
DECLARE @app int = (SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0);
DECLARE @parent int = (SELECT Id FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND MenuCode='bzss.serv'
    AND ParentId=0 AND MenuType='dir' AND IsDeleted=0);
DECLARE @creator int, @nick nvarchar(128);
SELECT TOP (1) @creator=Id,@nick=NickName FROM dbo.tb_Auth_User
WHERE IsAdmin=1 AND IsDeleted=0 AND IsActived=1 ORDER BY Id;
IF @parent IS NULL OR @creator IS NULL THROW 51001, 'Missing BZSS service directory or administrator', 1;
IF NOT EXISTS (SELECT 1 FROM dbo.tb_Auth_AppsMenu WITH (UPDLOCK,HOLDLOCK)
    WHERE AppsId=@app AND IsDeleted=0 AND (MenuCode='bzss.serv-statuses' OR
    RoutePath='/serv4-item-statuses' OR (MenuName=N'产品服务状态' AND ParentId=@parent)))
INSERT dbo.tb_Auth_AppsMenu
    (AppsId,ParentId,MenuCode,MenuName,MenuType,IconName,RoutePath,SortIndex,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
VALUES (@app,@parent,'bzss.serv-statuses',N'产品服务状态','menu','CheckCircleOutlined',
        '/serv4-item-statuses',50,0,0,0,@creator,@nick,SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND ParentId=@parent AND IsDeleted=0
    AND MenuCode='bzss.serv-statuses' AND MenuName=N'产品服务状态' AND RoutePath='/serv4-item-statuses')
    THROW 51002, 'Conflicting service status menu', 1;
COMMIT;
SELECT Id, ParentId, MenuName, RoutePath, SortIndex FROM dbo.tb_Auth_AppsMenu
WHERE AppsId=@app AND ParentId=@parent AND IsDeleted=0 ORDER BY SortIndex;
