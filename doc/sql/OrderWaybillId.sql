-- LinkWinBzss：提单使用独立自增主键，每个订单最多一份有效提单。
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET NUMERIC_ROUNDABORT OFF;
IF DB_NAME() <> N'LinkWinBzss' THROW 51000, 'Expected LinkWinBzss', 1;

BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @table int = OBJECT_ID(N'dbo.tb_Order_Waybill', N'U');
    IF @table IS NULL THROW 51001, 'Missing waybill table', 1;
    DECLARE @rows bigint = (SELECT COUNT_BIG(*) FROM dbo.tb_Order_Waybill WITH (TABLOCKX, HOLDLOCK));
    IF COL_LENGTH('dbo.tb_Order_Waybill','Id') IS NULL
    BEGIN
        DECLARE @pk sysname = (
            SELECT name FROM sys.indexes
            WHERE object_id=@table AND is_primary_key=1
              AND INDEX_COL('dbo.tb_Order_Waybill',index_id,1)='OrderId'
              AND INDEX_COL('dbo.tb_Order_Waybill',index_id,2) IS NULL
        );
        IF @pk IS NULL THROW 51002, 'Expected primary key on OrderId', 1;
        ALTER TABLE dbo.tb_Order_Waybill ADD Id bigint IDENTITY(1,1) NOT NULL;
        DECLARE @ddl nvarchar(max) = N'ALTER TABLE dbo.tb_Order_Waybill DROP CONSTRAINT ' + QUOTENAME(@pk);
        EXEC sys.sp_executesql @ddl;
        EXEC sys.sp_executesql N'ALTER TABLE dbo.tb_Order_Waybill ADD CONSTRAINT PK_tb_Order_Waybill PRIMARY KEY CLUSTERED (Id)';
        CREATE UNIQUE INDEX UX_tb_Order_Waybill_OrderId ON dbo.tb_Order_Waybill(OrderId) WHERE IsDeleted=0;
    END;
    IF NOT EXISTS (
        SELECT 1 FROM sys.identity_columns c JOIN sys.indexes i ON i.object_id=c.object_id
        WHERE c.object_id=@table AND c.name='Id' AND TYPE_NAME(c.user_type_id)='bigint'
          AND i.is_primary_key=1 AND INDEX_COL('dbo.tb_Order_Waybill',i.index_id,1)='Id'
          AND INDEX_COL('dbo.tb_Order_Waybill',i.index_id,2) IS NULL
    ) OR NOT EXISTS (
        SELECT 1 FROM sys.indexes WHERE object_id=@table AND name='UX_tb_Order_Waybill_OrderId'
          AND is_unique=1 AND is_disabled=0 AND has_filter=1
          AND INDEX_COL('dbo.tb_Order_Waybill',index_id,1)='OrderId'
          AND INDEX_COL('dbo.tb_Order_Waybill',index_id,2) IS NULL
    ) OR @rows <> (SELECT COUNT_BIG(*) FROM dbo.tb_Order_Waybill)
        THROW 51003, 'Waybill migration verification failed', 1;
    EXEC sys.sp_refreshview N'dbo.vw_Order_BaseInfoHy';
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK;
    THROW;
END CATCH;
