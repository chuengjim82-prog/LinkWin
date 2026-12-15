IF DB_NAME() <> N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
SET XACT_ABORT ON;
BEGIN TRAN;
DECLARE @app bigint=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BASE' AND IsDeleted=0);
IF @app IS NULL THROW 51001,'Missing BASE app',1;
DECLARE @creator bigint,@nick nvarchar(64);
SELECT TOP 1 @creator=Id,@nick=NickName FROM dbo.tb_Auth_User WHERE IsAdmin=1 AND IsDeleted=0 ORDER BY Id;
IF @creator IS NULL THROW 51002,'Missing administrator',1;
IF NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudMenu WITH(UPDLOCK,HOLDLOCK) WHERE AppsId=@app AND MenuCode='logs' AND IsDeleted=0)
INSERT dbo.tb_Auth_CrudMenu(AppsId,ParentId,MenuCode,MenuName,MenuType,IconName,SortIndex,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
VALUES(@app,0,'logs',N'系统日志','dir','FileSearchOutlined',90,0,0,0,@creator,@nick,SYSUTCDATETIME());
DECLARE @root bigint=(SELECT Id FROM dbo.tb_Auth_CrudMenu WHERE AppsId=@app AND MenuCode='logs' AND IsDeleted=0 AND ParentId=0 AND MenuType='dir');
IF @root IS NULL THROW 51003,'Invalid log menu parent',1;
INSERT dbo.tb_Auth_CrudMenu(AppsId,ParentId,MenuCode,MenuName,MenuType,IconName,RoutePath,SortIndex,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT @app,@root,'logs.'+v.code,v.title,'menu',v.icon,'/logs/'+v.code,v.idx,0,0,0,@creator,@nick,SYSUTCDATETIME()
FROM (VALUES
('login',N'登录日志','LoginOutlined',10),
('access',N'访问日志','GlobalOutlined',20),
('operation',N'操作日志','FormOutlined',30),
('exception',N'异常日志','WarningOutlined',40),
('data-change',N'数据变更日志','HistoryOutlined',50)
) v(code,title,icon,idx)
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudMenu WITH(UPDLOCK,HOLDLOCK) WHERE AppsId=@app AND MenuCode='logs.'+v.code AND IsDeleted=0);
COMMIT;
