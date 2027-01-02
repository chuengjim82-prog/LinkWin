IF DB_NAME()<>N'LinkWinBase' THROW 51000,'Wrong database',1;
GO
-- Recheck current MASAR assignment before returning any business details.
CREATE OR ALTER VIEW dbo.vw_Msg_Inbox AS
SELECT r.Id,r.UserId,r.MessageId,r.IsRead,r.ReadAt,r.IsHandled,r.HandledAt,
    m.AppsId,m.MsgCode,m.MsgTypei,m.Priorityi,m.Title,m.Content,m.BizTable,m.BizId,m.BizNo,
    m.Payload,m.RoutePath,m.BeginAt,m.CreateTime
FROM dbo.tb_Msgs_Receiver r JOIN dbo.tb_Msgs_Message m ON m.Id=r.MessageId
WHERE r.IsDeleted=0 AND m.IsDeleted=0 AND m.IsActived=1 AND m.BeginAt<=SYSUTCDATETIME()
    AND (m.ExpireAt IS NULL OR m.ExpireAt>SYSUTCDATETIME())
    AND (m.MsgCode NOT LIKE 'Order.Masar.%' OR EXISTS (
        SELECT 1 FROM LinkWinBzss.dbo.tb_Order_BaseInfo b
        JOIN LinkWinBzss.dbo.tb_Order_Waybill w ON w.OrderId=b.Id AND w.IsDeleted=0
        WHERE b.Id=m.BizId AND ISNULL(b.IsDeleted,0)=0 AND COALESCE(NULLIF(b.OperatorId,0),b.CreatorId)=r.UserId
          AND w.Id=TRY_CONVERT(int,JSON_VALUE(m.Payload,'$.waybillId'))
          AND ISNULL(w.WaybillNo,N'')=JSON_VALUE(m.Payload,'$.bill')
          AND (m.MsgCode='Order.Masar.Registered' OR r.IsHandled=1 OR (b.Status1i=3 AND b.Status2i=30))));
