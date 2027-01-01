-- 海运订单发票出口商字段改名。保留原值，草稿仍允许为空。
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBzss' THROW 51000, N'请在 LinkWinBzss 执行', 1;

BEGIN TRANSACTION;
IF COL_LENGTH(N'dbo.tb_Order_Invoice', N'Exporter') IS NOT NULL
BEGIN
    IF COL_LENGTH(N'dbo.tb_Order_Invoice', N'ExporterName') IS NOT NULL
        THROW 51001, N'发票表同时存在两个出口商字段，请先核对数据', 1;
    EXEC sys.sp_rename N'dbo.tb_Order_Invoice.Exporter', N'ExporterName', N'COLUMN';
END;

IF NOT EXISTS (
    SELECT 1 FROM sys.columns
    WHERE object_id = OBJECT_ID(N'dbo.tb_Order_Invoice', N'U') AND name = N'ExporterName'
      AND user_type_id = TYPE_ID(N'nvarchar') AND max_length = 400 AND is_nullable = 1
)
    THROW 51002, N'发票出口商字段应为 nvarchar(200) NULL', 1;
COMMIT TRANSACTION;
