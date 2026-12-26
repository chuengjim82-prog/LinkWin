-- 旧库补登记参数读取。仅复用已有的系统参数查看权限，不新增角色授权。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51830,'Expected LinkWinBase',1;
BEGIN TRY
BEGIN TRAN;
DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BASE' AND IsDeleted=0),
    @path varchar(100)='/api/basc/parameters/value';
DECLARE @id int=(SELECT Id FROM dbo.tb_Auth_CrudInfo WITH(UPDLOCK,HOLDLOCK)
    WHERE AppsId=@app AND CrudCode='settings.parameters.view' AND IsDeleted=0);
IF @id IS NULL THROW 51831,'Missing parameter view permission',1;
IF EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem i WITH(UPDLOCK,HOLDLOCK)
    JOIN dbo.tb_Auth_CrudInfo f ON f.Id=i.CrudInfoId AND f.AppsId=@app AND f.IsDeleted=0
    WHERE i.IsDeleted=0 AND i.Method='GET' AND i.ApiPath=@path AND f.Id<>@id)
    THROW 51832,'Review existing parameter permission',1;
IF NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem WHERE CrudInfoId=@id AND IsDeleted=0 AND Method='GET' AND ApiPath=@path)
    INSERT dbo.tb_Auth_CrudItem(CrudInfoId,ParentId,Method,[Action],ApiPath,IsDeleted,CreatorId,CreatorNic,CreateTime)
    VALUES(@id,0,'GET','query',@path,0,0,'ParameterValuePermission',SYSUTCDATETIME());
COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
