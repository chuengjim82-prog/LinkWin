-- 在业务库执行。费用项目已改用 FeeUnitId，保留费用视图原有的单位名称列。
CREATE OR ALTER VIEW dbo.vw_Base_Serv4ItemCost
AS
SELECT a.Id, a.ServItemId, a.FeeItemId, a.SortIndex, a.PayType, a.IsNecessary,
       a.Remark, a.IsDeleted, a.CreatorId, a.CreatorNic, a.CreateTime,
       a.UpdaterId, a.UpdaterNic, a.UpdateTime, a.DeleterId, a.DeleterNic, a.DeleteTime,
       b.Code AS ServItemCode, b.NameEn AS ServItemNameEn, b.NameCn AS ServItemNameCn,
       b.SortIndex AS ServItemIndex,
       c.NameEn AS FeeItemNameEn, c.NameCn AS FeeItemNameCn,
       ISNULL(u.NameCN, '') AS FeeItemUnit, c.SuppType, c.IsReimb, c.IsSale, c.IsBuy
FROM dbo.tb_Base_Serv4ItemCost AS a
INNER JOIN dbo.tb_Base_Serv4Item AS b ON b.Id = a.ServItemId
INNER JOIN dbo.tb_Finis_FeeItem AS c ON c.Id = a.FeeItemId
LEFT JOIN dbo.tb_Finis_FeeUnit AS u ON u.Id = c.FeeUnitId AND u.IsDeleted = 0;
