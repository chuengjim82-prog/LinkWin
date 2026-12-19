-- 仅清理销售报价明细残留的旧列。主表必须已迁移，两表必须为空。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBzss'
    THROW 50001, N'请连接 LinkWinBzss 后执行。', 1;

BEGIN TRY
    BEGIN TRANSACTION;
    IF NOT EXISTS (
        SELECT 1 FROM sys.columns
        WHERE object_id = OBJECT_ID('dbo.tb_FinsXs_BjInfo')
          AND name = 'ServTypeId' AND TYPE_NAME(user_type_id) IN ('int','bigint') AND is_nullable = 0
    ) OR OBJECT_ID('dbo.tb_FinsXs_BjItem', 'U') IS NULL
        THROW 50002, N'字段结构与预期不一致，停止迁移。', 1;

    IF COL_LENGTH('dbo.tb_FinsXs_BjItem', 'ServTypeId') IS NULL
    BEGIN
        COMMIT;
        RETURN;
    END;

    IF EXISTS (SELECT 1 FROM dbo.tb_FinsXs_BjInfo WITH (TABLOCKX, HOLDLOCK))
       OR EXISTS (SELECT 1 FROM dbo.tb_FinsXs_BjItem WITH (TABLOCKX, HOLDLOCK))
        THROW 50003, N'销售报价表已有数据，请先核对每张单据的子类型，停止迁移。', 1;

    DROP INDEX IF EXISTS IX_tb_FinsXs_BjItem_ServTypeId ON dbo.tb_FinsXs_BjItem;
    ALTER TABLE dbo.tb_FinsXs_BjItem DROP COLUMN ServTypeId;
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK;
    THROW;
END CATCH;
