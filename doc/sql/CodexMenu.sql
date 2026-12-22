SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBase' THROW 51000, 'Expected LinkWinBase', 1;
BEGIN TRANSACTION;
DECLARE @app int = (SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BASE' AND IsDeleted=0);
DECLARE @creator int, @nick nvarchar(128);
SELECT TOP (1) @creator=Id, @nick=NickName FROM dbo.tb_Auth_User
WHERE IsAdmin=1 AND IsDeleted=0 AND IsActived=1 ORDER BY Id;
IF @app IS NULL OR @creator IS NULL THROW 51001, 'Missing BASE app or administrator', 1;

DECLARE @root int = (SELECT Id FROM dbo.tb_Auth_AppsMenu WITH (UPDLOCK,HOLDLOCK)
    WHERE AppsId=@app AND IsDeleted=0 AND ParentId=0 AND MenuName=N'系统设置' AND MenuType='dir');
IF @root IS NULL
BEGIN
    INSERT dbo.tb_Auth_AppsMenu
        (AppsId,ParentId,MenuCode,MenuName,MenuType,IconName,SortIndex,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
    VALUES (@app,0,'settings',N'系统设置','dir','SettingOutlined',50,0,0,0,@creator,@nick,SYSUTCDATETIME());
    SET @root=SCOPE_IDENTITY();
END;
IF NOT EXISTS (SELECT 1 FROM dbo.tb_Auth_AppsMenu WITH (UPDLOCK,HOLDLOCK)
    WHERE AppsId=@app AND IsDeleted=0 AND (MenuCode='settings.codex' OR RoutePath='/basc/codex' OR MenuName=N'单据编码'))
    INSERT dbo.tb_Auth_AppsMenu
        (AppsId,ParentId,MenuCode,MenuName,MenuType,IconName,RoutePath,SortIndex,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
    VALUES (@app,@root,'settings.codex',N'单据编码','menu','NumberOutlined','/basc/codex',10,0,0,0,@creator,@nick,SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND ParentId=@root AND IsDeleted=0
    AND MenuName=N'单据编码' AND RoutePath='/basc/codex' AND MenuType='menu' AND IsHided=0)
    THROW 51002, 'Conflicting Codex menu', 1;
COMMIT;
