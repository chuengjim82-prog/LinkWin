-- 仅供旧版 MixedIds.sql 迁移使用。按业务类型维护费用的现行视图见 Serv4ItemCostKind.sql。
CREATE OR ALTER VIEW dbo.vw_Base_Serv4ItemCost
AS
SELECT a.Id, a.ServItemId, a.FeeItemId, a.SortIndex, a.PayType, a.IsNecessary,
       a.Remark, a.IsDeleted, a.CreatorId, a.CreatorNic, a.CreateTime,
       a.UpdaterId, a.UpdaterNic, a.UpdateTime, a.DeleterId, a.DeleterNic, a.DeleteTime,
       b.Code AS ServItemCode, b.NameLtId AS ServItemNameLtId,
       b.SortIndex AS ServItemIndex,
       c.NameLtId AS FeeItemNameLtId, u.NameLtId AS FeeUnitNameLtId,
       c.SuppType, c.IsReimb, c.IsSale, c.IsBuy
FROM dbo.tb_Base_Serv4ItemCost AS a
INNER JOIN dbo.tb_Base_Serv4Item AS b ON b.Id = a.ServItemId
INNER JOIN dbo.tb_Finis_FeeItem AS c ON c.Id = a.FeeItemId
LEFT JOIN dbo.tb_Finis_FeeUnit AS u ON u.Id = c.FeeUnitId AND u.IsDeleted = 0;
