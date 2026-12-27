CREATE OR ALTER VIEW dbo.vw_Base_SuppCustAgent
AS
SELECT s.Id, s.Code, tr.NameEn, n.DefaultVal AS NameCn, tr.NameLc, s.CountryId, t.SuppType,
       s.Contact, s.Phone, s.WebUrl, s.Address, s.Remark, s.IsActived, s.NameLtId, s.SortIndex
FROM dbo.tb_Base_Supplier AS s
INNER JOIN dbo.tb_Base_SuppType AS t ON t.SupplierId = s.Id
    AND t.SuppType = 'CustAgent' AND t.IsDeleted = 0 AND t.IsActived = 1
LEFT JOIN LinkWinBase.dbo.tb_Basc_LangText AS n ON n.Id = s.NameLtId AND n.IsDeleted = 0
OUTER APPLY (
    SELECT MAX(CASE WHEN l.LangCode = 'en' THEN i.LangTextVal END) AS NameEn,
           MAX(CASE WHEN l.LangCode = 'ar' THEN i.LangTextVal END) AS NameLc
    FROM LinkWinBase.dbo.tb_Basc_LangTextItem AS i
    INNER JOIN LinkWinBase.dbo.tb_Basc_Language AS l ON l.Id = i.LanguageId
    WHERE i.LangTextId = n.Id AND i.IsDeleted = 0 AND l.IsDeleted = 0
) AS tr
WHERE s.IsDeleted = 0 AND s.IsActived = 1;
