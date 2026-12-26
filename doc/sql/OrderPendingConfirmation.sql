-- 合并订单管理状态，保留原有轨迹、语言资源和全部二级状态。
-- 历史迁移脚本，仅适用旧关联表架构，当前状态定义请使用 SeedSeaOrderStatuses.sql。
IF COL_LENGTH('dbo.tb_Base_Serv5Status','ServItemId') IS NOT NULL THROW 51009,'Legacy migration only',1;
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME() <> N'LinkWinBzss' THROW 51000, 'Expected LinkWinBzss', 1;
BEGIN TRY
    BEGIN TRAN;
    IF NOT EXISTS (SELECT 1 FROM dbo.tb_Base_Serv5Status WITH (UPDLOCK,HOLDLOCK)
        WHERE StatusLevel=1 AND ObjectType=1 AND Statusi=10 AND Statuss='Mgmt.PendingConfirmation'
        AND ServKindId IS NULL AND IsActived=1 AND IsVisibled=1 AND IsDeleted=0)
        THROW 51001, 'Missing active pending confirmation status', 1;
    IF EXISTS (SELECT 1 FROM dbo.tb_Base_Serv4ItemStatus a
        JOIN dbo.tb_Base_Serv5Status d ON d.Id=a.ServStatusId
        WHERE a.IsDeleted=0 AND d.IsDeleted=0 AND d.Statuss='Mgmt.Draft')
        THROW 51002, 'Unexpected draft service links', 1;

    DECLARE @df sysname, @value nvarchar(max);
    SELECT @df=name,@value=REPLACE(REPLACE(definition,'(',''),')','')
    FROM sys.default_constraints WHERE parent_object_id=OBJECT_ID('dbo.tb_Order_BaseInfo')
        AND COL_NAME(parent_object_id,parent_column_id)='Statusi';
    IF @value NOT IN ('0','10') THROW 51003, 'Unexpected order status default', 1;
    IF @value='0'
    BEGIN
        DECLARE @sql nvarchar(max)=N'ALTER TABLE dbo.tb_Order_BaseInfo DROP CONSTRAINT '+QUOTENAME(@df);
        EXEC sys.sp_executesql @sql;
    END;
    IF @df IS NULL OR @value='0'
        ALTER TABLE dbo.tb_Order_BaseInfo ADD CONSTRAINT DF_Order_BaseInfo_Statusi DEFAULT (10) FOR Statusi;

    UPDATE dbo.tb_Order_BaseInfo SET Statusi=10 WHERE Statusi=0 AND IsDeleted=0;
    DECLARE @orders int=@@ROWCOUNT;
    UPDATE dbo.tb_Base_Serv5Status SET IsDeleted=1,IsActived=0,IsVisibled=0,DeleteTime=SYSUTCDATETIME()
    WHERE StatusLevel=1 AND ObjectType=1 AND Statusi=0 AND Statuss='Mgmt.Draft'
        AND ServKindId IS NULL AND IsDeleted=0;
    DECLARE @defs int=@@ROWCOUNT;
    COMMIT;
    SELECT @orders AS MigratedOrders,@defs AS RetiredDefinitions;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
