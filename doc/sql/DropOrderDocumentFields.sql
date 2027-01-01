-- 先升级 Bzss、Docs。永久移除提单和发票的 7 列，保留订单预约号与收货人快照。
SET XACT_ABORT ON;
SET LOCK_TIMEOUT 10000;
IF DB_NAME() <> N'LinkWinBzss' THROW 51000, N'请连接 LinkWinBzss', 1;

BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @view nvarchar(max) = OBJECT_DEFINITION(OBJECT_ID(N'dbo.vw_Order_BaseInfoHy', N'V'));
    IF @view IS NULL OR COL_LENGTH('dbo.tb_Order_Waybill','ConsigneeName') IS NULL
       OR COL_LENGTH('dbo.tb_Order_Invoice','InvoiceNo') IS NULL
        THROW 51001, N'缺少海运订单视图、提单或发票表字段', 1;

    -- 在现有定义上只去掉两项投影，保留多语言副本、关联条件和 OrderBookingNo。
    IF @view LIKE N'%w.BookingNo,%' OR @view LIKE N'%w.ETD,%'
    BEGIN
        SET @view = REPLACE(REPLACE(@view, N'w.BookingNo,', N''), N'w.ETD,', N'');
        SET @view = REPLACE(REPLACE(@view, N'CREATE OR ALTER VIEW', N'ALTER VIEW'), N'CREATE VIEW', N'ALTER VIEW');
        EXEC sys.sp_executesql @view;
    END;
    ALTER TABLE dbo.tb_Order_Waybill DROP COLUMN IF EXISTS BookingNo;
    ALTER TABLE dbo.tb_Order_Waybill DROP COLUMN IF EXISTS ManifestConfirmedAt;
    ALTER TABLE dbo.tb_Order_Waybill DROP COLUMN IF EXISTS ETD;
    ALTER TABLE dbo.tb_Order_Waybill DROP COLUMN IF EXISTS ShipperAddress;
    ALTER TABLE dbo.tb_Order_Invoice DROP COLUMN IF EXISTS TransType;
    ALTER TABLE dbo.tb_Order_Invoice DROP COLUMN IF EXISTS DealDetails;
    ALTER TABLE dbo.tb_Order_Invoice DROP COLUMN IF EXISTS IsPaymentVoucher;
    EXEC sys.sp_refreshview N'dbo.vw_Order_BaseInfoHy';
    EXEC sys.sp_executesql N'SELECT TOP (0) ConsigneeName, OrderBookingNo, InvoiceNo FROM dbo.vw_Order_BaseInfoHy';
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
