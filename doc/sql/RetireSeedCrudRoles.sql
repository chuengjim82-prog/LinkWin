-- 仅适用于 2026-12-25 开发库的两批初始化角色。默认演练回滚。
-- 需提交时在同一连接中先执行 EXEC sys.sp_set_session_context N'RetireSeedRoles',1。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBase' OR @@TRANCOUNT <> 0 THROW 51400,'Expected LinkWinBase without an outer transaction',1;
DECLARE @apply bit=ISNULL(TRY_CONVERT(bit,SESSION_CONTEXT(N'RetireSeedRoles')),0);
EXEC sys.sp_set_session_context N'RetireSeedRoles',NULL;
DECLARE @company datetime='2026-12-25T03:42:57.437', @master datetime='2026-12-25T03:59:27.837',
    @now datetime=SYSUTCDATETIME(), @tag nvarchar(32)=N'RetireSeedRoles-20261225', @lock int;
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
    JOIN dbo.tb_Basc_LangText t WITH(UPDLOCK,HOLDLOCK) ON t.Id=r.NameLtId AND t.IsDeleted=0 AND t.UpdateTime IS NULL
        AND t.TextName=r.RoleCode AND t.TextCode=CONCAT('Name.',r.Id) AND t.CreateTime=r.CreateTime
    JOIN dbo.tb_Basc_LangArea l ON l.Id=t.AreaId AND l.AreaCode='Auth.CrudRole' AND l.AppsId=0
    WHERE r.IsDeleted=0 AND r.IsSystem=0 AND r.ParentId=0 AND r.IsActived=1 AND r.UpdateTime IS NULL
        AND ISNULL(r.Remark,'')='' AND a.AppsCode IN ('BASE','BZSS')
        AND ((r.CreateTime=@company AND r.Id BETWEEN 1 AND 8 AND r.RoleCode LIKE 'company.%')
          OR (r.CreateTime=@master AND r.Id BETWEEN 77 AND 144 AND r.RoleCode NOT LIKE 'company.%'))
        AND PARSENAME(r.RoleCode,1) IN ('view','create','edit','delete');

    IF NOT EXISTS(SELECT 1 FROM @roles) AND
        (SELECT COUNT(*) FROM dbo.tb_Auth_CrudRole WHERE IsDeleted=1 AND DeleterNic=@tag)=76
    BEGIN
        ROLLBACK;
        SELECT 'Already applied' AS Result;
        RETURN;
    END;
    IF (SELECT COUNT(*) FROM @roles WHERE App='BASE')<>16 OR (SELECT COUNT(*) FROM @roles WHERE App='BZSS')<>60
        THROW 51402,'Seed roles changed',1;
    IF EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudRoleUser u WITH(UPDLOCK,HOLDLOCK) JOIN @roles r ON r.Id=u.CrudRoleId)
        OR EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudRoleField g WITH(UPDLOCK,HOLDLOCK) JOIN @roles r ON r.Id=g.CrudRoleId)
        OR EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudRole c WITH(UPDLOCK,HOLDLOCK) JOIN @roles r ON r.Id=c.ParentId WHERE c.IsDeleted=0)
        THROW 51403,'Role is in use',1;
    IF (SELECT COUNT(*) FROM dbo.tb_Auth_CrudRoleCrud g WITH(UPDLOCK,HOLDLOCK)
        JOIN @roles x ON x.Id=g.CrudRoleId JOIN dbo.tb_Auth_CrudRole r ON r.Id=x.Id
        JOIN dbo.tb_Auth_CrudInfo f ON f.Id=g.CrudInfoId AND f.AppsId=r.AppsId AND f.IsDeleted=0
        WHERE g.IsDeleted=0 AND g.CreateTime=f.CreateTime AND g.CreatorId=r.CreatorId
          AND (g.CreateTime=x.Creation OR (x.Creation=@company AND g.CreateTime=@master
               AND r.RoleCode IN ('company.create','company.edit') AND f.CrudCode IN ('country.lookup','city.lookup'))))<>269
        THROW 51404,'Seed grants changed',1;

    UPDATE g SET IsDeleted=1,DeleterId=0,DeleterNic=@tag,DeleteTime=@now
    FROM dbo.tb_Auth_CrudRoleCrud g JOIN @roles x ON g.CrudRoleId=x.Id WHERE g.IsDeleted=0;
    IF @@ROWCOUNT<>269 THROW 51405,'Unexpected grant count',1;
    UPDATE v SET IsDeleted=1,DeleterId=0,DeleterNic=@tag,DeleteTime=@now
    FROM dbo.tb_Basc_LangTextItem v JOIN @roles x ON x.NameLtId=v.LangTextId WHERE v.IsDeleted=0;
    IF @@ROWCOUNT<>152 OR EXISTS(SELECT 1 FROM dbo.tb_Basc_LangTextItem v JOIN @roles x ON v.LangTextId=x.NameLtId
        WHERE v.DeleterNic=@tag AND (v.UpdateTime IS NOT NULL OR v.CreateTime<>x.Creation))
        THROW 51406,'Role translations changed',1;
    UPDATE t SET IsDeleted=1,DeleterId=0,DeleterNic=@tag,DeleteTime=@now
    FROM dbo.tb_Basc_LangText t JOIN @roles x ON x.NameLtId=t.Id WHERE t.IsDeleted=0;
    IF @@ROWCOUNT<>76 THROW 51407,'Unexpected role name count',1;
    UPDATE r SET IsDeleted=1,DeleterId=0,DeleterNic=@tag,DeleteTime=@now
    FROM dbo.tb_Auth_CrudRole r JOIN @roles x ON r.Id=x.Id WHERE r.IsDeleted=0;
    IF @@ROWCOUNT<>76 THROW 51408,'Unexpected role count',1;
    IF @apply=1 COMMIT; ELSE ROLLBACK;
    SELECT IIF(@apply=1,'Committed','Rolled back') AS Result, @tag AS AuditTag;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
