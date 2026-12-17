-- 海运订单列表设计稿。依赖 OrderDesign.md 中拟建的订单表。
CREATE OR ALTER VIEW dbo.vw_Order_BaseInfoHy
AS
WITH Boxes AS (
    SELECT OrderId, COUNT(*) AS ContainerCount,
           COUNT(ReleasedAt) AS ReleasedCount,
           COUNT(SignedTime) AS SignedCount,
           COUNT(ReturnedTime) AS ReturnedCount,
           COUNT(ReturnedPortTime) AS ReturnedPortCount,
           COUNT(ClosedAt) AS ClosedCount,
           COUNT(CASE WHEN Statusi = 80 AND ClosedAt IS NULL THEN 1 END) AS PendingReturnCount
    FROM dbo.tb_OdrHy_Container
    WHERE IsDeleted = 0
    GROUP BY OrderId
), Invoices AS (
    SELECT OrderId, COUNT(*) AS InvoiceCount
    FROM dbo.tb_Order_Invoice
    WHERE IsDeleted = 0
    GROUP BY OrderId
), Goods AS (
    SELECT OrderId, COUNT(*) AS GoodsLineCount
    FROM dbo.tb_OdrHy__GoodsInfo
    WHERE IsDeleted = 0
    GROUP BY OrderId
)
SELECT o.Id, o.OrderNo, o.OrderDate, o.CustomerId, c.NameCn AS CustomerName,
       o.CustomerRefNo, o.ServKindId, k.NameCn AS ServKindName,
       o.ServTypeId, t.NameCn AS ServTypeName, o.ServNameId, p.NameCn AS ServName,
       o.XsBjInfoId, o.SalesId, o.OperatorId, o.Statusi, o.Status1, o.ClosedAt, o.Remark,
       w.WaybillNo, w.BookingNo, w.CarrierId, w.Vessel, w.VoyageNo,
       w.OriginPortId, w.DestPortId, w.CustomsPortId, w.ConsigneeId, w.ConsigneeName,
       w.ETD, w.ETA, w.ArrivedAt, w.DischargedAt, w.DeclarationNo, w.SplitAt,
       COALESCE(b.ContainerCount, 0) AS ContainerCount,
       COALESCE(b.ReleasedCount, 0) AS ReleasedCount,
       COALESCE(b.SignedCount, 0) AS SignedCount,
       COALESCE(b.PendingReturnCount, 0) AS PendingReturnCount,
       COALESCE(b.ReturnedCount, 0) AS ReturnedCount,
       COALESCE(b.ReturnedPortCount, 0) AS ReturnedPortCount,
       COALESCE(b.ClosedCount, 0) AS ClosedCount,
       COALESCE(i.InvoiceCount, 0) AS InvoiceCount,
       COALESCE(g.GoodsLineCount, 0) AS GoodsLineCount
FROM dbo.tb_Order_BaseInfo AS o
JOIN dbo.tb_Base_Serv1Kind AS k ON k.Id = o.ServKindId AND k.Code = 'HY'
LEFT JOIN dbo.tb_Base_Customer AS c ON c.Id = o.CustomerId
LEFT JOIN dbo.tb_Base_Serv2Type AS t ON t.Id = o.ServTypeId
LEFT JOIN dbo.tb_Base_Serv3Name AS p ON p.Id = o.ServNameId
LEFT JOIN dbo.tb_Order_Waybill AS w ON w.OrderId = o.Id AND w.IsDeleted = 0
LEFT JOIN Boxes AS b ON b.OrderId = o.Id
LEFT JOIN Invoices AS i ON i.OrderId = o.Id
LEFT JOIN Goods AS g ON g.OrderId = o.Id
WHERE o.IsDeleted = 0;
GO
