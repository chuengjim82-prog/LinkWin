-- 提单收件人地址扩容，保留可空性和原有数据。
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBzss' THROW 51000, 'Expected LinkWinBzss', 1;
IF NOT EXISTS (
    SELECT 1 FROM sys.columns
    WHERE object_id = OBJECT_ID(N'dbo.tb_Base_Consignee') AND name = N'Address'
      AND user_type_id = TYPE_ID(N'nvarchar') AND is_nullable = 1 AND max_length IN (200, 510)
) THROW 51001, 'Unexpected consignee address definition', 1;

IF COL_LENGTH(N'dbo.tb_Base_Consignee', N'Address') = 200
    ALTER TABLE dbo.tb_Base_Consignee ALTER COLUMN Address nvarchar(255) NULL;
