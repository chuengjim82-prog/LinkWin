-- 订单附件保存建单时的类型。当前语言的 AttnName 由 Bzss 返回。
SET XACT_ABORT ON;
SET LOCK_TIMEOUT 10000;
IF DB_NAME() <> N'LinkWinBzss' THROW 51000, 'Expected LinkWinBzss', 1;

BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @objectId int = OBJECT_ID(N'dbo.tb_Order_ServiceAttn', N'U');
    IF (SELECT COUNT(*) FROM sys.columns
        WHERE object_id = @objectId AND name IN (N'AttnName', N'AttnType')) <> 1
        THROW 51001, 'Expected exactly one order attachment type column', 1;

    DECLARE @columnId int = (
        SELECT column_id FROM sys.columns
        WHERE object_id = @objectId AND name IN (N'AttnName', N'AttnType')
          AND user_type_id = TYPE_ID(N'varchar') AND max_length = 50 AND is_nullable = 0
    );
    IF @columnId IS NULL THROW 51002, 'Expected varchar(50) NOT NULL', 1;

    IF COL_LENGTH(N'dbo.tb_Order_ServiceAttn', N'AttnName') IS NOT NULL
        EXEC sys.sp_rename N'dbo.tb_Order_ServiceAttn.AttnName', N'AttnType', N'COLUMN';

    IF NOT EXISTS (SELECT 1 FROM sys.columns
                   WHERE object_id = @objectId AND column_id = @columnId AND name = N'AttnType')
        THROW 51003, 'Order attachment column rename failed', 1;

    DECLARE @description nvarchar(100) = N'附件类型（建单时的模板类型）';
    IF EXISTS (SELECT 1 FROM sys.extended_properties WHERE class = 1 AND major_id = @objectId
               AND minor_id = @columnId AND name = N'MS_Description')
        EXEC sys.sp_updateextendedproperty N'MS_Description', @description,
            N'SCHEMA', N'dbo', N'TABLE', N'tb_Order_ServiceAttn', N'COLUMN', N'AttnType';
    ELSE
        EXEC sys.sp_addextendedproperty N'MS_Description', @description,
            N'SCHEMA', N'dbo', N'TABLE', N'tb_Order_ServiceAttn', N'COLUMN', N'AttnType';
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK;
    THROW;
END CATCH;
