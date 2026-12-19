-- 2026-12-19 LinkWinBzss 开发库快照。只删除清单中的 22 个外键。回退使用 RestoreOrderForeignKeys.sql。
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET LOCK_TIMEOUT 10000;
IF DB_NAME() <> N'LinkWinBzss' THROW 51000, 'Expected LinkWinBzss', 1;

BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @tables TABLE (id int PRIMARY KEY);
    INSERT @tables VALUES
        (OBJECT_ID(N'dbo.tb_OdrHy_Container', N'U')),
        (OBJECT_ID(N'dbo.tb_OdrHy_GoodsInfo', N'U')),
        (OBJECT_ID(N'dbo.tb_Order_BaseInfo', N'U')),
        (OBJECT_ID(N'dbo.tb_Order_Invoice', N'U')),
        (OBJECT_ID(N'dbo.tb_Order_ServiceAttn', N'U')),
        (OBJECT_ID(N'dbo.tb_Order_TrackingInfo', N'U')),
        (OBJECT_ID(N'dbo.tb_Order_Waybill', N'U')),
        (OBJECT_ID(N'dbo.tb_Order_ServiceCost', N'U'));
    DECLARE @expected TABLE (fk sysname PRIMARY KEY, parentTable sysname, parentCols nvarchar(256), refTable sysname, refCols nvarchar(256));
    INSERT @expected VALUES
        (N'FK__tb_OdrHy___CsRec__3B40CD36', N'tb_OdrHy_Container', N'CsReceiverId', N'tb_Base_CsReceiver', N'Id'),
        (N'FK__tb_OdrHy___Deliv__3D2915A8', N'tb_OdrHy_Container', N'DeliverySupplierId', N'tb_Base_Supplier', N'Id'),
        (N'FK__tb_OdrHy___Order__395884C4', N'tb_OdrHy_Container', N'OrderId', N'tb_Order_BaseInfo', N'Id'),
        (N'FK__tb_OdrHy___Picku__3C34F16F', N'tb_OdrHy_Container', N'PickupSupplierId', N'tb_Base_Supplier', N'Id'),
        (N'FK__tb_OdrHy___Retur__3E1D39E1', N'tb_OdrHy_Container', N'ReturnSupplierId', N'tb_Base_Supplier', N'Id'),
        (N'FK__tb_OdrHy___Order__44CA3770', N'tb_OdrHy_GoodsInfo', N'OrderId', N'tb_Order_BaseInfo', N'Id'),
        (N'FK__tb_OdrHy_GoodsIn__47A6A41B', N'tb_OdrHy_GoodsInfo', N'OrderId,ContainerId', N'tb_OdrHy_Container', N'OrderId,Id'),
        (N'FK__tb_OdrHy_GoodsIn__489AC854', N'tb_OdrHy_GoodsInfo', N'OrderId,InvoiceId', N'tb_Order_Invoice', N'OrderId,Id'),
        (N'FK__tb_Order___Custo__208CD6FA', N'tb_Order_BaseInfo', N'CustomerId', N'tb_Base_Customer', N'Id'),
        (N'FK__tb_Order___ServK__2180FB33', N'tb_Order_BaseInfo', N'ServKindId', N'tb_Base_Serv1Kind', N'Id'),
        (N'FK__tb_Order___ServN__236943A5', N'tb_Order_BaseInfo', N'ServNameId', N'tb_Base_Serv3Name', N'Id'),
        (N'FK__tb_Order___ServT__22751F6C', N'tb_Order_BaseInfo', N'ServTypeId', N'tb_Base_Serv2Type', N'Id'),
        (N'FK__tb_Order___Order__2CF2ADDF', N'tb_Order_Invoice', N'OrderId', N'tb_Order_BaseInfo', N'Id'),
        (N'FK__tb_Order___Order__4B7734FF', N'tb_Order_ServiceAttn', N'OrderId', N'tb_Order_BaseInfo', N'Id'),
        (N'FK__tb_Order_Service__5224328E', N'tb_Order_ServiceAttn', N'OrderId,ContainerId', N'tb_OdrHy_Container', N'OrderId,Id'),
        (N'FK__tb_Order_Service__531856C7', N'tb_Order_ServiceAttn', N'OrderId,InvoiceId', N'tb_Order_Invoice', N'OrderId,Id'),
        (N'FK__tb_Order___ServI__4C6B5938', N'tb_Order_ServiceAttn', N'ServItemAttnId', N'tb_Base_Serv4ItemAttn', N'Id'),
        (N'FK__tb_Order___Order__6442E2C9', N'tb_Order_TrackingInfo', N'OrderId', N'tb_Order_BaseInfo', N'Id'),
        (N'FK__tb_Order_Trackin__671F4F74', N'tb_Order_TrackingInfo', N'OrderId,ContainerId', N'tb_OdrHy_Container', N'OrderId,Id'),
        (N'FK__tb_Order___Broke__339FAB6E', N'tb_Order_Waybill', N'BrokerId', N'tb_Base_Supplier', N'Id'),
        (N'FK__tb_Order___Consi__32AB8735', N'tb_Order_Waybill', N'ConsigneeId', N'tb_Base_Consignee', N'Id'),
        (N'FK__tb_Order___Order__31B762FC', N'tb_Order_Waybill', N'OrderId', N'tb_Order_BaseInfo', N'Id');

    IF (SELECT COUNT(*) FROM sys.foreign_keys WHERE parent_object_id IN (SELECT id FROM @tables)) <> 22
        THROW 51001, 'Unexpected order FK count', 1;
    IF EXISTS (
        SELECT * FROM @expected
        EXCEPT
        SELECT f.name, OBJECT_NAME(f.parent_object_id),
            STRING_AGG(COL_NAME(c.parent_object_id,c.parent_column_id), ',') WITHIN GROUP (ORDER BY c.constraint_column_id),
            OBJECT_NAME(f.referenced_object_id),
            STRING_AGG(COL_NAME(c.referenced_object_id,c.referenced_column_id), ',') WITHIN GROUP (ORDER BY c.constraint_column_id)
        FROM sys.foreign_keys f
        JOIN sys.foreign_key_columns c ON c.constraint_object_id=f.object_id
        WHERE f.parent_object_id IN (SELECT id FROM @tables)
          AND OBJECT_SCHEMA_NAME(f.referenced_object_id)='dbo'
          AND f.is_disabled=0 AND f.is_not_trusted=0 AND f.is_not_for_replication=0
          AND f.update_referential_action=0 AND f.delete_referential_action=0
        GROUP BY f.name,f.parent_object_id,f.referenced_object_id
    ) THROW 51002, 'Order FK definitions differ from captured metadata', 1;

    ALTER TABLE dbo.[tb_OdrHy_Container] DROP CONSTRAINT [FK__tb_OdrHy___CsRec__3B40CD36];
    ALTER TABLE dbo.[tb_OdrHy_Container] DROP CONSTRAINT [FK__tb_OdrHy___Deliv__3D2915A8];
    ALTER TABLE dbo.[tb_OdrHy_Container] DROP CONSTRAINT [FK__tb_OdrHy___Order__395884C4];
    ALTER TABLE dbo.[tb_OdrHy_Container] DROP CONSTRAINT [FK__tb_OdrHy___Picku__3C34F16F];
    ALTER TABLE dbo.[tb_OdrHy_Container] DROP CONSTRAINT [FK__tb_OdrHy___Retur__3E1D39E1];
    ALTER TABLE dbo.[tb_OdrHy_GoodsInfo] DROP CONSTRAINT [FK__tb_OdrHy___Order__44CA3770];
    ALTER TABLE dbo.[tb_OdrHy_GoodsInfo] DROP CONSTRAINT [FK__tb_OdrHy_GoodsIn__47A6A41B];
    ALTER TABLE dbo.[tb_OdrHy_GoodsInfo] DROP CONSTRAINT [FK__tb_OdrHy_GoodsIn__489AC854];
    ALTER TABLE dbo.[tb_Order_BaseInfo] DROP CONSTRAINT [FK__tb_Order___Custo__208CD6FA];
    ALTER TABLE dbo.[tb_Order_BaseInfo] DROP CONSTRAINT [FK__tb_Order___ServK__2180FB33];
    ALTER TABLE dbo.[tb_Order_BaseInfo] DROP CONSTRAINT [FK__tb_Order___ServN__236943A5];
    ALTER TABLE dbo.[tb_Order_BaseInfo] DROP CONSTRAINT [FK__tb_Order___ServT__22751F6C];
    ALTER TABLE dbo.[tb_Order_Invoice] DROP CONSTRAINT [FK__tb_Order___Order__2CF2ADDF];
    ALTER TABLE dbo.[tb_Order_ServiceAttn] DROP CONSTRAINT [FK__tb_Order___Order__4B7734FF];
    ALTER TABLE dbo.[tb_Order_ServiceAttn] DROP CONSTRAINT [FK__tb_Order_Service__5224328E];
    ALTER TABLE dbo.[tb_Order_ServiceAttn] DROP CONSTRAINT [FK__tb_Order_Service__531856C7];
    ALTER TABLE dbo.[tb_Order_ServiceAttn] DROP CONSTRAINT [FK__tb_Order___ServI__4C6B5938];
    ALTER TABLE dbo.[tb_Order_TrackingInfo] DROP CONSTRAINT [FK__tb_Order___Order__6442E2C9];
    ALTER TABLE dbo.[tb_Order_TrackingInfo] DROP CONSTRAINT [FK__tb_Order_Trackin__671F4F74];
    ALTER TABLE dbo.[tb_Order_Waybill] DROP CONSTRAINT [FK__tb_Order___Broke__339FAB6E];
    ALTER TABLE dbo.[tb_Order_Waybill] DROP CONSTRAINT [FK__tb_Order___Consi__32AB8735];
    ALTER TABLE dbo.[tb_Order_Waybill] DROP CONSTRAINT [FK__tb_Order___Order__31B762FC];

    IF EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id IN (SELECT id FROM @tables))
        THROW 51003, 'Expected no order foreign keys', 1;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
