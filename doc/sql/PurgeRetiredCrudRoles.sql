-- 仅适用于 2026-12-25 开发库的两批初始化角色。默认演练回滚。
-- 需提交时在同一连接中先执行 EXEC sys.sp_set_session_context N'PurgeRetiredRoles',1。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBase' OR @@TRANCOUNT <> 0 THROW 51400,'Expected LinkWinBase without an outer transaction',1;
DECLARE @apply bit=ISNULL(TRY_CONVERT(bit,SESSION_CONTEXT(N'PurgeRetiredRoles')),0);
EXEC sys.sp_set_session_context N'PurgeRetiredRoles',NULL;
DECLARE @company datetime='2026-12-25T03:42:57.437', @master datetime='2026-12-25T03:59:27.837',
    @tag nvarchar(32)=N'RetireSeedRoles-20261225', @lock int;
BEGIN TRY
    BEGIN TRAN;
    EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51401,'Language configuration busy',1;

    DECLARE @roles TABLE(Id int PRIMARY KEY,NameLtId int UNIQUE,App varchar(10),Creation datetime);
    INSERT @roles
    SELECT r.Id,r.NameLtId,a.AppsCode,r.CreateTime
    FROM dbo.tb_Auth_CrudRole r WITH(UPDLOCK,HOLDLOCK)
    JOIN dbo.tb_Auth_AppsInfo a ON a.Id=r.AppsId AND a.IsDeleted=0
    JOIN dbo.tb_Auth_CrudInfo f ON f.AppsId=r.AppsId AND f.CrudCode=r.RoleCode AND f.IsDeleted=0
        AND f.CreateTime=r.CreateTime AND f.CreatorId=r.CreatorId AND f.NameLtId<>r.NameLtId
    JOIN dbo.tb_Basc_LangText t WITH(UPDLOCK,HOLDLOCK) ON t.Id=r.NameLtId AND t.IsDeleted=1 AND t.DeleterNic=@tag AND t.DeleteTime=r.DeleteTime AND t.UpdateTime IS NULL
        AND t.TextName=r.RoleCode AND t.TextCode=CONCAT('Name.',r.Id) AND t.CreateTime=r.CreateTime
    JOIN dbo.tb_Basc_LangArea l ON l.Id=t.AreaId AND l.AreaCode='Auth.CrudRole' AND l.AppsId=0
    WHERE r.IsDeleted=1 AND r.DeleterNic=@tag AND r.DeleterId=0 AND r.IsSystem=0 AND r.ParentId=0 AND r.IsActived=1 AND r.UpdateTime IS NULL
        AND ISNULL(r.Remark,'')='' AND a.AppsCode IN ('BASE','BZSS')
        AND ((r.CreateTime=@company AND r.Id BETWEEN 1 AND 8 AND r.RoleCode LIKE 'company.%')
          OR (r.CreateTime=@master AND r.Id BETWEEN 77 AND 144 AND r.RoleCode NOT LIKE 'company.%'))
        AND PARSENAME(r.RoleCode,1) IN ('view','create','edit','delete');

    IF (SELECT COUNT(*) FROM @roles WHERE App='BASE')<>16 OR (SELECT COUNT(*) FROM @roles WHERE App='BZSS')<>60
        THROW 51402,'Unexpected retired roles',1;
    IF EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudRoleUser u WITH(UPDLOCK,HOLDLOCK) JOIN @roles r ON r.Id=u.CrudRoleId)
        OR EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudRoleField g WITH(UPDLOCK,HOLDLOCK) JOIN @roles r ON r.Id=g.CrudRoleId)
        OR EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudRole c WITH(UPDLOCK,HOLDLOCK) JOIN @roles r ON r.Id=c.ParentId OR (r.NameLtId=c.NameLtId AND c.Id<>r.Id))
        OR EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudInfo f WITH(UPDLOCK,HOLDLOCK) JOIN @roles r ON r.NameLtId=f.NameLtId)
        THROW 51403,'Role or text is in use',1;

    DELETE g FROM dbo.tb_Auth_CrudRoleCrud g JOIN @roles r ON r.Id=g.CrudRoleId
    WHERE g.IsDeleted=1 AND g.DeleterNic=@tag AND g.DeleterId=0;
    IF @@ROWCOUNT<>269 OR EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudRoleCrud g WITH(UPDLOCK,HOLDLOCK) JOIN @roles r ON r.Id=g.CrudRoleId)
        THROW 51404,'Unexpected role grants',1;
    DELETE c FROM dbo.tb_Auth_CrudRole c JOIN @roles r ON r.Id=c.Id;
    IF @@ROWCOUNT<>76 THROW 51405,'Unexpected role count',1;
    DELETE v FROM dbo.tb_Basc_LangTextItem v JOIN @roles r ON r.NameLtId=v.LangTextId
    WHERE v.IsDeleted=1 AND v.DeleterNic=@tag AND v.DeleterId=0 AND v.CreateTime=r.Creation;
    IF @@ROWCOUNT<>152 OR EXISTS(SELECT 1 FROM dbo.tb_Basc_LangTextItem v WITH(UPDLOCK,HOLDLOCK) JOIN @roles r ON r.NameLtId=v.LangTextId)
        THROW 51406,'Unexpected translations',1;
    DELETE t FROM dbo.tb_Basc_LangText t JOIN @roles r ON r.NameLtId=t.Id;
    IF @@ROWCOUNT<>76 THROW 51407,'Unexpected role names',1;

    -- 恢复原接口，仅检查同应用内的冲突。
    UPDATE i SET IsDeleted=0,DeleterId=NULL,DeleterNic=NULL,DeleteTime=NULL
    FROM dbo.tb_Auth_CrudItem i JOIN dbo.tb_Auth_CrudInfo f ON f.Id=i.CrudInfoId
    JOIN dbo.tb_Auth_AppsInfo a ON a.Id=f.AppsId
    WHERE i.Id=5 AND f.Id=4 AND a.AppsCode='BASE' AND a.IsDeleted=0 AND f.IsDeleted=0
      AND f.CrudCode='company.delete' AND i.IsDeleted=1 AND i.Method='DELETE'
      AND i.[Action]='delete' AND i.ApiPath='/api/base/company/{id}'
      AND NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem j WITH(UPDLOCK,HOLDLOCK)
          JOIN dbo.tb_Auth_CrudInfo k ON k.Id=j.CrudInfoId AND k.AppsId=f.AppsId
          WHERE j.IsDeleted=0 AND j.Method=i.Method AND j.ApiPath=i.ApiPath);
    IF @@ROWCOUNT<>1 THROW 51408,'Unexpected company.delete mapping',1;
    IF @apply=1 COMMIT; ELSE ROLLBACK;
    SELECT IIF(@apply=1,'Committed','Rolled back') AS Result, @tag AS AuditTag;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
