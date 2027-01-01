CREATE OR ALTER VIEW dbo.vw_Base_Supplier
AS
WITH Categories AS (
    SELECT SupplierId, STRING_AGG(CONVERT(varchar(max), SuppType), ',')
           WITHIN GROUP (ORDER BY Id) AS SuppType
    FROM dbo.tb_Base_SuppType
    WHERE IsDeleted = 0 AND IsActived = 1
    GROUP BY SupplierId
)
SELECT s.Id, s.Code, s.CountryId, c.SuppType,
       s.Contact, s.Phone, s.WebUrl, s.Address, s.Remark, s.IsActived, s.IsDeleted,
       s.CreatorId, s.CreatorNic, s.CreateTime, s.UpdaterId, s.UpdaterNic, s.UpdateTime,
       s.DeleterId, s.DeleterNic, s.DeleteTime, s.NameLtId, s.SortIndex
FROM dbo.tb_Base_Supplier AS s
LEFT JOIN Categories AS c ON c.SupplierId = s.Id
WHERE s.IsDeleted = 0 AND s.IsActived = 1;
