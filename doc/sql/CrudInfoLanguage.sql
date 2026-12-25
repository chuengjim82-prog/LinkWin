-- 适用于已改为 NameLtId 的 LinkWinBase。仅初始化公共模块，不改写功能或授权记录。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
IF COL_LENGTH('dbo.tb_Auth_CrudInfo','NameLtId') IS NULL
    OR COL_LENGTH('dbo.tb_Auth_CrudInfo','AppsId') IS NULL
    OR COL_LENGTH('dbo.tb_Auth_CrudInfo','DataInfoId') IS NULL
    THROW 51001,'Check tb_Auth_CrudInfo schema before deployment',1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int,@uid int,@nick nvarchar(128);
    EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',
        @LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51002,'Language configuration busy',1;
    IF NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaCode='Auth.CrudInfo' AND IsDeleted=0)
    BEGIN
        SELECT TOP 1 @uid=Id,@nick=NickName FROM dbo.tb_Auth_User
            WHERE IsAdmin=1 AND IsDeleted=0 AND IsActived=1 ORDER BY Id;
        IF @uid IS NULL THROW 51003,'Missing administrator',1;
        INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(0,0,3,'Auth.CrudInfo',N'功能名称',0,0,@uid,@nick,SYSUTCDATETIME());
    END;
    IF (SELECT COUNT(*) FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaCode='Auth.CrudInfo' AND IsDeleted=0)<>1
        OR NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaCode='Auth.CrudInfo' AND IsDeleted=0 AND AreaType=3)
        THROW 51004,'Conflicting Auth.CrudInfo area',1;
    COMMIT;
    SELECT Id,AppsId,AreaCode,AreaName,AreaType FROM dbo.tb_Basc_LangArea
        WHERE AppsId=0 AND AreaCode='Auth.CrudInfo' AND IsDeleted=0;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
