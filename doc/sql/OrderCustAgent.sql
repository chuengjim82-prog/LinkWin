-- 订单创建、资料审核统一使用订单主表的清关代理。不同库存在差异时先人工核对。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME() <> N'LinkWinBzss' THROW 51000, N'请在 LinkWinBzss 执行', 1;
IF COL_LENGTH(N'dbo.tb_Order_BaseInfo', N'CustAgentId') IS NULL
    OR OBJECT_ID(N'dbo.tb_Order_Waybill', N'U') IS NULL
    THROW 51001, N'订单结构不完整', 1;

BEGIN TRY
    BEGIN TRANSACTION;
    IF COL_LENGTH(N'dbo.tb_Order_Waybill', N'BrokerId') IS NOT NULL
    BEGIN
        EXEC sys.sp_executesql N'
            IF EXISTS (
                SELECT 1
                FROM dbo.tb_Order_Waybill w WITH (TABLOCKX, HOLDLOCK)
                LEFT JOIN dbo.tb_Order_BaseInfo b WITH (UPDLOCK, HOLDLOCK) ON b.Id = w.OrderId
                WHERE ISNULL(w.BrokerId, 0) <> 0 AND ISNULL(b.CustAgentId, 0) <> w.BrokerId
            ) THROW 51002, N''提单清关代理与订单不一致，已停止删列'', 1;';
        IF EXISTS (SELECT 1 FROM sys.sql_modules WHERE definition LIKE N'%BrokerId%')
            THROW 51003, N'数据库模块仍引用 BrokerId', 1;
        ALTER TABLE dbo.tb_Order_Waybill DROP COLUMN BrokerId;
    END;
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK;
    THROW;
END CATCH;
