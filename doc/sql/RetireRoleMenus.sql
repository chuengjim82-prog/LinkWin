-- 仅停用 BASE 的两个旧角色分配入口。保留历史关联和全部角色成员，不新增授权。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51800,'Expected LinkWinBase',1;
BEGIN TRY
BEGIN TRAN;
DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BASE' AND IsDeleted=0),
        @now datetime=SYSUTCDATETIME(), @actor nvarchar(40)=N'RetireRoleMenus';
IF @app IS NULL THROW 51801,'Missing BASE',1;
DECLARE @old TABLE(Id int PRIMARY KEY, Op varchar(10), Root varchar(100));
INSERT @old
SELECT f.Id,o.Op,'/api/auth/'+p.Name
FROM (VALUES('crud-role-cruds'),('crud-role-users')) p(Name)
CROSS JOIN (VALUES('view'),('create'),('edit'),('delete')) o(Op)
JOIN dbo.tb_Auth_CrudInfo f WITH(UPDLOCK,HOLDLOCK)
  ON f.AppsId=@app AND f.IsDeleted=0 AND f.CrudCode='auth.'+p.Name+'.'+o.Op;
DECLARE @menus TABLE(Id int PRIMARY KEY);
INSERT @menus SELECT Id FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
WHERE AppsId=@app AND IsDeleted=0 AND MenuCode IN ('auth.crud-role-cruds','auth.crud-role-users');

IF EXISTS(SELECT 1 FROM @old) OR EXISTS(SELECT 1 FROM @menus)
BEGIN
    DECLARE @view int=(SELECT Id FROM dbo.tb_Auth_CrudInfo WHERE AppsId=@app AND CrudCode='auth.crud-roles.view' AND IsDeleted=0),
            @grantId int=(SELECT Id FROM dbo.tb_Auth_CrudInfo WHERE AppsId=@app AND CrudCode='auth.crud-roles.grant' AND IsDeleted=0);
    IF NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND MenuCode='auth.crud-roles'
                  AND CrudInfoId=@view AND IsDeleted=0 AND IsHided=0)
       OR EXISTS(SELECT 1 FROM (VALUES(@view,'GET'),(@grantId,'PUT')) v(Id,Verb)
                 WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem WHERE CrudInfoId=v.Id AND Method=v.Verb
                                  AND ApiPath='/api/auth/crud-roles/{id}/grants' AND IsDeleted=0))
        THROW 51802,'Unified menu or grants API unavailable',1;
    IF EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudRoleCrud g WITH(UPDLOCK,HOLDLOCK)
              JOIN @old o ON o.Id=g.CrudInfoId JOIN dbo.tb_Auth_CrudRole r ON r.Id=g.CrudRoleId
              WHERE g.IsDeleted=0 AND r.IsDeleted=0 AND
                (r.AppsId<>@app OR NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudRoleCrud
                    WHERE CrudRoleId=r.Id AND CrudInfoId=@view AND IsDeleted=0)
                 OR (o.Op<>'view' AND NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudRoleCrud
                    WHERE CrudRoleId=r.Id AND CrudInfoId=@grantId AND IsDeleted=0))))
        THROW 51803,'Review legacy role access before retiring menus',1;
    IF EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsMenu WHERE IsDeleted=0 AND Id NOT IN (SELECT Id FROM @menus)
              AND (ParentId IN (SELECT Id FROM @menus) OR CrudInfoId IN (SELECT Id FROM @old)))
       OR EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudInfo WHERE IsDeleted=0 AND ParentId IN (SELECT Id FROM @old)
                 AND Id NOT IN (SELECT Id FROM @old))
       OR EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem i JOIN @old o ON i.CrudInfoId=o.Id
                 WHERE i.IsDeleted=0 AND i.ApiPath NOT IN (o.Root,o.Root+'/{id}'))
        THROW 51804,'Unexpected menu, feature or API dependency',1;

    UPDATE dbo.tb_Auth_CrudRoleCrud SET IsDeleted=1,DeleterId=0,DeleterNic=@actor,DeleteTime=@now
    WHERE IsDeleted=0 AND CrudInfoId IN (SELECT Id FROM @old);
    UPDATE dbo.tb_Auth_CrudItem SET IsDeleted=1,DeleterId=0,DeleterNic=@actor,DeleteTime=@now
    WHERE IsDeleted=0 AND CrudInfoId IN (SELECT Id FROM @old);
    UPDATE dbo.tb_Auth_AppsMenu SET IsDeleted=1,DeleterId=0,DeleterNic=@actor,DeleteTime=@now
    WHERE Id IN (SELECT Id FROM @menus);
    UPDATE dbo.tb_Auth_CrudInfo SET IsDeleted=1,DeleterId=0,DeleterNic=@actor,DeleteTime=@now
    WHERE Id IN (SELECT Id FROM @old);
END;
COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
