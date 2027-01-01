CREATE OR ALTER VIEW dbo.vw_Base_SuppCustAgent
AS
SELECT s.Id, s.Code, s.CountryId, t.SuppType,
       s.Contact, s.Phone, s.WebUrl, s.Address, s.Remark, s.IsActived, s.NameLtId, s.SortIndex
FROM dbo.tb_Base_Supplier AS s
INNER JOIN dbo.tb_Base_SuppType AS t ON t.SupplierId = s.Id
    AND t.SuppType = 'CustAgent' AND t.IsDeleted = 0 AND t.IsActived = 1
WHERE s.IsDeleted = 0 AND s.IsActived = 1;
