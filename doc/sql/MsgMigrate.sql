-- Upgrade only. Run all batches on the same connection, stop on first error.
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBzss' THROW 51000,'Wrong database',1;
BEGIN TRANSACTION;
IF OBJECT_ID('dbo.tb_Order_MasarNotice','U') IS NOT NULL
BEGIN
    IF EXISTS(SELECT 1 FROM sys.sql_expression_dependencies WHERE referenced_id=OBJECT_ID('dbo.tb_Order_MasarNotice'))
        THROW 51000,'Review dependencies before migrating notifications',1;
    DECLARE @count int=(SELECT COUNT(*) FROM dbo.tb_Order_MasarNotice WITH(TABLOCKX,HOLDLOCK));
    IF EXISTS(SELECT 1 FROM dbo.tb_Order_MasarNotice WHERE UserId<=0)
        THROW 51000,'Resolve legacy recipients first',1;
    INSERT dbo.tb_Order_MasarMsgOutbox(OrderId,WaybillId,WaybillNo,UserId,ResultCode,SeenAt,CreateTime,ReadAt)
    SELECT TOP (@count) OrderId,WaybillId,WaybillNo,UserId,ResultCode,SeenAt,CreateTime,ReadAt
    FROM dbo.tb_Order_MasarNotice ORDER BY CreateTime,Id;
    EXEC dbo.usp_Order_DeliverMasar @Batch=2147483647;
    IF EXISTS(SELECT 1 FROM dbo.tb_Order_MasarNotice n WHERE NOT EXISTS(
        SELECT 1 FROM LinkWinBase.dbo.tb_Msgs_Message m JOIN LinkWinBase.dbo.tb_Msgs_Receiver r ON r.MessageId=m.Id
        JOIN LinkWinBase.dbo.tb_Auth_AppsInfo a ON m.AppsId=a.Id AND a.AppsCode='BZSS' AND a.IsDeleted=0
        WHERE r.UserId=n.UserId AND m.BizId=n.OrderId AND m.MsgCode='Order.Masar.'+n.ResultCode
          AND JSON_VALUE(m.Payload,'$.waybillId')=CONVERT(varchar(12),n.WaybillId)
          AND JSON_VALUE(m.Payload,'$.bill')=ISNULL(n.WaybillNo,N'')
          AND ISNULL(JSON_VALUE(m.Payload,'$.seenAt'),'')=ISNULL(CONVERT(varchar(30),n.SeenAt,126)+'Z','')
          AND m.CreateTime=n.CreateTime AND (n.ReadAt IS NULL OR r.ReadAt=n.ReadAt)))
        THROW 51000,'Notification reconciliation failed',1;
    DROP TABLE dbo.tb_Order_MasarNotice;
END;
GO
-- Temporary projection for binaries running during a rolling upgrade. No second inbox.
CREATE OR ALTER VIEW dbo.tb_Order_MasarNotice AS
SELECT m.Id,m.BizId OrderId,TRY_CONVERT(int,JSON_VALUE(m.Payload,'$.waybillId')) WaybillId,
    CONVERT(nvarchar(255),JSON_VALUE(m.Payload,'$.bill')) WaybillNo,r.UserId,
    CONVERT(varchar(40),SUBSTRING(m.MsgCode,13,40)) ResultCode,
    TRY_CONVERT(datetime2(3),JSON_VALUE(m.Payload,'$.seenAt'),127) SeenAt,m.CreateTime,r.ReadAt
FROM LinkWinBase.dbo.tb_Msgs_Message m JOIN LinkWinBase.dbo.tb_Msgs_Receiver r ON m.Id=r.MessageId
JOIN LinkWinBase.dbo.tb_Auth_AppsInfo a ON a.Id=m.AppsId AND a.AppsCode='BZSS' AND a.IsDeleted=0
WHERE m.MsgCode LIKE 'Order.Masar.%' AND m.IsDeleted=0 AND m.IsActived=1 AND r.IsDeleted=0 AND r.IsHandled=0;
GO
CREATE OR ALTER TRIGGER dbo.tr_MasarNotice_Insert ON dbo.tb_Order_MasarNotice INSTEAD OF INSERT AS
BEGIN
    SET NOCOUNT ON;
    INSERT dbo.tb_Order_MasarMsgOutbox(OrderId,WaybillId,WaybillNo,UserId,ResultCode,SeenAt)
    SELECT OrderId,WaybillId,WaybillNo,UserId,ResultCode,SeenAt FROM inserted WHERE UserId>0;
    EXEC dbo.usp_Order_DeliverMasar;
END;
GO
CREATE OR ALTER TRIGGER dbo.tr_MasarNotice_Read ON dbo.tb_Order_MasarNotice INSTEAD OF UPDATE AS
BEGIN
    SET NOCOUNT ON;
    UPDATE r SET IsRead=1,ReadAt=i.ReadAt FROM LinkWinBase.dbo.tb_Msgs_Receiver r
    JOIN inserted i ON i.Id=r.MessageId AND i.UserId=r.UserId
    JOIN deleted d ON d.Id=i.Id AND d.UserId=i.UserId WHERE i.ReadAt IS NOT NULL AND r.IsRead=0;
END;
GO
COMMIT;
