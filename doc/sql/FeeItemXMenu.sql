SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBase' THROW 51000, 'Expected LinkWinBase', 1;
BEGIN TRANSACTION;
DECLARE @app int = (SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0);
DECLARE @parent int = (SELECT Id FROM dbo.tb_Auth_CrudMenu WHERE AppsId=@app AND MenuCode='bzss.serv'
    AND ParentId=0 AND MenuType='dir' AND IsDeleted=0);
DECLARE @creator int, @nick nvarchar(128);
SELECT TOP (1) @creator=Id,@nick=NickName FROM dbo.tb_Auth_User
WHERE IsAdmin=1 AND IsDeleted=0 AND IsActived=1 ORDER BY Id;
IF @parent IS NULL OR @creator IS NULL THROW 51001, 'Missing BZSS service directory or administrator', 1;
IF NOT EXISTS (SELECT 1 FROM dbo.tb_Auth_CrudMenu WITH (UPDLOCK,HOLDLOCK)
    WHERE AppsId=@app AND IsDeleted=0 AND (MenuCode='bzss.fee-item-x' OR
    RoutePath='/fee-item-x' OR (MenuName=N'业务收支本项目' AND ParentId=@parent)))
INSERT dbo.tb_Auth_CrudMenu
    (AppsId,ParentId,MenuCode,MenuName,MenuType,IconName,RoutePath,SortIndex,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
VALUES (@app,@parent,'bzss.fee-item-x',N'业务收支本项目','menu','AccountBookOutlined',
        '/fee-item-x',60,0,0,0,@creator,@nick,SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM dbo.tb_Auth_CrudMenu WHERE AppsId=@app AND ParentId=@parent AND IsDeleted=0
    AND MenuCode='bzss.fee-item-x' AND MenuName=N'业务收支本项目' AND RoutePath='/fee-item-x')
    THROW 51002, 'Conflicting fee item X menu', 1;
COMMIT;
SELECT Id, ParentId, MenuName, RoutePath, SortIndex FROM dbo.tb_Auth_CrudMenu
WHERE AppsId=@app AND ParentId=@parent AND IsDeleted=0 ORDER BY SortIndex;
