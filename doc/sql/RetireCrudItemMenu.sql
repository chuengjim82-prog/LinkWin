-- 仅清理 BASE 未绑定功能的原接口菜单及其独立名称，保留接口映射。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51600,'Expected LinkWinBase',1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BASE' AND IsDeleted=0),
        @id int,@text int,@lock int,@now datetime=SYSUTCDATETIME(),@actor nvarchar(32)=N'RetireCrudItemMenu';
    EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51601,'Language configuration busy',1;
    IF NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=@app AND MenuCode='auth.crud-infos' AND RoutePath='/auth/crud-infos' AND IsDeleted=0 AND IsHided=0)
        THROW 51602,'Feature menu missing',1;
    SET @id=(SELECT Id FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=@app AND MenuCode='auth.crud-items' AND IsDeleted=0);
    IF @id IS NOT NULL
    BEGIN
        SELECT @text=NameLtId FROM dbo.tb_Auth_AppsMenu WHERE Id=@id
            AND RoutePath='/auth/crud-items' AND ISNULL(CrudInfoId,0)=0;
        IF @text IS NULL OR EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
            WHERE IsDeleted=0 AND (ParentId=@id OR (NameLtId=@text AND Id<>@id)))
            THROW 51603,'Menu changed, linked or in use',1;
        UPDATE dbo.tb_Basc_LangText SET IsDeleted=1,DeleterId=0,DeleterNic=@actor,DeleteTime=@now
            WHERE Id=@text AND IsDeleted=0 AND TextName='auth.crud-items' AND TextCode=CONCAT('Name.',@id);
        IF @@ROWCOUNT<>1 THROW 51604,'Unexpected menu name',1;
        UPDATE dbo.tb_Basc_LangTextItem SET IsDeleted=1,DeleterId=0,DeleterNic=@actor,DeleteTime=@now
            WHERE LangTextId=@text AND IsDeleted=0;
        UPDATE dbo.tb_Auth_AppsMenu SET IsDeleted=1,DeleterId=0,DeleterNic=@actor,DeleteTime=@now
            WHERE Id=@id AND IsDeleted=0;
        IF @@ROWCOUNT<>1 THROW 51605,'Unexpected menu count',1;
    END;
    COMMIT;
    SELECT @id AS RetiredMenuId,@text AS RetiredTextId;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
