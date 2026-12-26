-- 在应用、功能、岗位初始化后执行。只初始化新角色的功能，不覆盖已有角色的手工配置。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51810,'Expected LinkWinBase',1;
BEGIN TRY
BEGIN TRAN;
DECLARE @lock int, @now datetime=SYSUTCDATETIME(), @actor nvarchar(32)=N'AppAdminRoles',
    @area int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaCode='Auth.CrudRole' AND AreaType=3 AND IsDeleted=0);
EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
IF @lock<0 OR @area IS NULL THROW 51811,'Missing language area or busy',1;
DECLARE @apps TABLE(App int PRIMARY KEY, RoleId int, Created bit DEFAULT 0);
INSERT @apps(App,RoleId)
SELECT a.Id,r.Id FROM dbo.tb_Auth_AppsInfo a WITH(UPDLOCK,HOLDLOCK)
LEFT JOIN dbo.tb_Auth_CrudRole r WITH(UPDLOCK,HOLDLOCK) ON r.AppsId=a.Id AND r.RoleCode='system.admin' AND r.IsDeleted=0
WHERE a.IsDeleted=0;
IF EXISTS(SELECT 1 FROM @apps a JOIN dbo.tb_Auth_CrudRole r ON a.RoleId=r.Id WHERE r.IsActived=0)
    THROW 51812,'Review disabled administrator roles',1;
DECLARE @admins TABLE(App int,Uid int,BegDate date,EndDate date,PRIMARY KEY(App,Uid));
INSERT @admins SELECT a.App,g.UserId,g.BegDate,g.EndDate FROM @apps a
JOIN dbo.tb_Auth_AppsUser g WITH(UPDLOCK,HOLDLOCK) ON g.AppsId=a.App AND g.IsAdmin=1 AND g.IsDeleted=0;
IF EXISTS(SELECT 1 FROM @apps a JOIN dbo.tb_Auth_CrudRoleUser u WITH(UPDLOCK,HOLDLOCK) ON u.CrudRoleId=a.RoleId AND u.IsDeleted=0
          LEFT JOIN @admins g ON g.App=a.App AND g.Uid=u.AuthUserId
          WHERE g.Uid IS NULL OR EXISTS(SELECT u.BegDate,u.EndDate EXCEPT SELECT g.BegDate,g.EndDate))
    THROW 51813,'Review manual administrator memberships before migration',1;
DECLARE @app int,@text int,@role int;
WHILE EXISTS(SELECT 1 FROM @apps WHERE RoleId IS NULL)
BEGIN
    SELECT @app=MIN(App) FROM @apps WHERE RoleId IS NULL;
    INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    VALUES(@area,CONCAT('Pending.',NEWID()),'system.admin',N'系统管理员',10,0,0,@actor,@now);
    SET @text=SCOPE_IDENTITY();
    INSERT dbo.tb_Auth_CrudRole(AppsId,ParentId,NameLtId,RoleCode,SortIndex,IsSystem,IsActived,Remark,IsDeleted,CreatorId,CreatorNic,CreateTime)
    VALUES(@app,0,@text,'system.admin',10,1,1,N'',0,0,@actor,@now);
    SET @role=SCOPE_IDENTITY();
    UPDATE @apps SET RoleId=@role,Created=1 WHERE App=@app;
    UPDATE dbo.tb_Basc_LangText SET TextCode=CONCAT('Name.',@role) WHERE Id=@text;
    INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT @text,Id,IIF(LangCode='en',N'System administrator',N'مسؤول النظام'),0,0,@actor,@now
    FROM dbo.tb_Basc_Language WHERE LangCode IN ('en','ar') AND IsDeleted=0;
END;
UPDATE r SET IsSystem=1,UpdaterId=0,UpdaterNic=@actor,UpdateTime=@now
FROM dbo.tb_Auth_CrudRole r JOIN @apps a ON r.Id=a.RoleId WHERE r.IsSystem=0;
INSERT dbo.tb_Auth_CrudRoleCrud(CrudRoleId,CrudInfoId,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT a.RoleId,f.Id,0,0,@actor,@now FROM @apps a JOIN dbo.tb_Auth_CrudInfo f ON f.AppsId=a.App AND f.IsDeleted=0
WHERE a.Created=1;
INSERT dbo.tb_Auth_CrudRoleUser(CrudRoleId,AuthUserId,BegDate,EndDate,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT a.RoleId,g.Uid,g.BegDate,g.EndDate,0,0,@actor,@now FROM @admins g JOIN @apps a ON a.App=g.App
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudRoleUser u WHERE u.CrudRoleId=a.RoleId AND u.AuthUserId=g.Uid AND u.IsDeleted=0);
COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
