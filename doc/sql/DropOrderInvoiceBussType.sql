-- 先升级 Bzss、Docs。若有贸易类型数据，停止迁移。
SET XACT_ABORT ON;
SET LOCK_TIMEOUT 10000;
IF DB_NAME() <> N'LinkWinBzss' THROW 51000, N'请连接 LinkWinBzss', 1;
IF OBJECT_ID(N'dbo.tb_Order_Invoice', N'U') IS NULL THROW 51001, N'缺少发票表', 1;

IF COL_LENGTH(N'dbo.tb_Order_Invoice', N'BussType') IS NOT NULL
BEGIN
    BEGIN TRY
        BEGIN TRANSACTION;
        EXEC sys.sp_executesql N'
            IF EXISTS (SELECT 1 FROM dbo.tb_Order_Invoice WITH (TABLOCKX) WHERE BussType IS NOT NULL)
                THROW 51002, N''贸易类型存在数据，已停止删除'', 1;';
        ALTER TABLE dbo.tb_Order_Invoice DROP COLUMN BussType;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
