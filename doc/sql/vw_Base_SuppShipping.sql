CREATE OR ALTER VIEW dbo.vw_Base_SuppShipping
AS
SELECT s.Id, s.Code, s.CountryId, t.SuppType,
       s.Contact, s.Phone, s.WebUrl, s.Address, s.Remark, s.IsActived, s.NameLtId, s.SortIndex
FROM dbo.vw_Base_Supplier AS s
JOIN dbo.tb_Base_SuppType AS t ON t.SupplierId = s.Id
WHERE t.SuppType = 'Shipping' AND t.IsDeleted = 0 AND t.IsActived = 1;
