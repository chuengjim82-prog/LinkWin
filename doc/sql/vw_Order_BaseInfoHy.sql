-- 海运订单列表，一单一行。
CREATE OR ALTER VIEW dbo.vw_Order_BaseInfoHy
AS
WITH Boxes AS (
    SELECT OrderId, COUNT(*) AS ContainerCount,
           COUNT(ReleasedAt) AS ReleasedCount,
           COUNT(SignedTime) AS SignedCount,
           COUNT(ReturnedTime) AS ReturnedCount,
           COUNT(ReturnedPortTime) AS ReturnedPortCount,
           COUNT(ClosedAt) AS ClosedCount,
           COUNT(CASE WHEN Status2i = 80 AND ClosedAt IS NULL THEN 1 END) AS PendingReturnCount
    FROM dbo.tb_OdrHy_Container
    WHERE IsDeleted = 0
    GROUP BY OrderId
), Goods AS (
    SELECT OrderId, COUNT(*) AS GoodsLineCount
    FROM dbo.tb_OdrHy_GoodsInfo
    WHERE IsDeleted = 0
    GROUP BY OrderId
)
SELECT o.Id, o.OrderNo, o.OrderDate, o.CustomerId, c.NameCn AS CustomerName,
       o.ServKindId, k.NameLtId AS ServKindNameLtId,
       o.ServTypeId, t.NameLtId AS ServTypeNameLtId, o.ServNameId, p.NameLtId AS ServNameLtId,
       o.CustAgentId, w.BrokerAuthCode, o.ClearanceTime, o.DeclareDocNo, o.TransAgentId, o.TransAgentDept,
       o.NeedDelivery, o.XsBjInfoId, o.SaleManId, o.OperatorId, o.Status1Id, o.Status1i, o.Status2Id, o.Status2i, o.ClosedAt, o.Remark,
       w.WaybillNo, o.BookingNo AS OrderBookingNo, w.CarrierId, w.Vessel, w.VoyageNo,
       w.OriginPortName, w.DestPortName, w.CustomsPortId, w.CustomsId, w.ConsigneeId, w.ConsigneeName,
       w.ETA, w.ArrivedAt, w.DischargedAt, COALESCE(o.DeclarationNo, w.DeclarationNo) AS DeclarationNo, w.SplitAt,
       COALESCE(b.ContainerCount, 0) AS ContainerCount,
       COALESCE(b.ReleasedCount, 0) AS ReleasedCount,
       COALESCE(b.SignedCount, 0) AS SignedCount,
       COALESCE(b.PendingReturnCount, 0) AS PendingReturnCount,
       COALESCE(b.ReturnedCount, 0) AS ReturnedCount,
       COALESCE(b.ReturnedPortCount, 0) AS ReturnedPortCount,
       COALESCE(b.ClosedCount, 0) AS ClosedCount,
       i.Id AS InvoiceId, i.InvoiceNo, i.InvoiceDate, i.Currency AS InvoiceCurrency, i.TtlAmount AS InvoiceAmount,
       COALESCE(g.GoodsLineCount, 0) AS GoodsLineCount,
       k.NameLtCn AS ServKindNameLtCn, t.NameLtCn AS ServTypeNameLtCn, p.NameLtCn AS ServNameLtCn
FROM dbo.tb_Order_BaseInfo AS o
JOIN dbo.tb_Base_Serv1Kind AS k ON k.Id = o.ServKindId AND k.Code = 'HY'
LEFT JOIN dbo.tb_Base_Customer AS c ON c.Id = o.CustomerId
LEFT JOIN dbo.tb_Base_Serv2Type AS t ON t.Id = o.ServTypeId
LEFT JOIN dbo.tb_Base_Serv3Name AS p ON p.Id = o.ServNameId
LEFT JOIN dbo.tb_Order_Waybill AS w ON w.OrderId = o.Id AND w.IsDeleted = 0
LEFT JOIN Boxes AS b ON b.OrderId = o.Id
LEFT JOIN dbo.tb_Order_Invoice AS i ON i.OrderId = o.Id AND i.IsDeleted = 0
LEFT JOIN Goods AS g ON g.OrderId = o.Id
WHERE ISNULL(o.IsDeleted, 0) = 0;
