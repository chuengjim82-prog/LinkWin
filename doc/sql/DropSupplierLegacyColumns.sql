-- 在 SupplierTypesAndNames.sql 之后执行。使用 sqlcmd -b 或遇错停止的同一连接。
SET XACT_ABORT ON;
SET NOCOUNT ON;

IF DB_NAME() <> 'LinkWinBzss'
    THROW 51000, N'请连接 LinkWinBzss 数据库。', 1;

BEGIN TRANSACTION;

-- 已删除的记录也要核对，防止丢失未迁移的历史值。
IF EXISTS (
    SELECT 1
    FROM dbo.tb_Base_Supplier AS s WITH (TABLOCKX, HOLDLOCK)
    LEFT JOIN LinkWinBase.dbo.tb_Basc_LangText AS n ON n.Id = s.NameLtId
    WHERE n.Id IS NULL OR n.DefaultVal <> s.NameCn
       OR (NULLIF(s.NameEn, '') IS NOT NULL AND NOT EXISTS (
           SELECT 1
           FROM LinkWinBase.dbo.tb_Basc_LangTextItem AS i
           JOIN LinkWinBase.dbo.tb_Basc_Language AS l ON l.Id = i.LanguageId
           WHERE i.LangTextId = n.Id AND l.LangCode = 'en' AND i.IsDeleted = 0
             AND i.LangTextVal = s.NameEn
       ))
       OR (NULLIF(s.NameLc, N'') IS NOT NULL AND s.NameLc NOT IN (s.Code, s.NameCn, s.NameEn)
           AND NOT EXISTS (
               SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangTextItem AS i
               WHERE i.LangTextId = n.Id AND i.IsDeleted = 0 AND i.LangTextVal = s.NameLc
           ))
       OR (NULLIF(s.SuppType, '') IS NOT NULL AND NOT EXISTS (
           SELECT 1 FROM dbo.tb_Base_SuppType AS t
           WHERE t.SupplierId = s.Id AND t.SuppType = s.SuppType
       ))
)
    THROW 51001, N'旧字段仍有未迁移数据，已停止删除。', 1;
GO

-- 保留单据匹配使用的名称别名，全部从语言表读取。
CREATE OR ALTER VIEW dbo.vw_Base_Supplier
AS
WITH Categories AS (
    SELECT SupplierId, STRING_AGG(CONVERT(varchar(max), SuppType), ',')
           WITHIN GROUP (ORDER BY Id) AS SuppType
    FROM dbo.tb_Base_SuppType
    WHERE IsDeleted = 0 AND IsActived = 1
    GROUP BY SupplierId
)
SELECT s.Id, s.Code, tr.NameEn, n.DefaultVal AS NameCn, tr.NameLc, s.CountryId, c.SuppType,
       s.Contact, s.Phone, s.WebUrl, s.Address, s.Remark, s.IsActived, s.IsDeleted,
       s.CreatorId, s.CreatorNic, s.CreateTime, s.UpdaterId, s.UpdaterNic, s.UpdateTime,
       s.DeleterId, s.DeleterNic, s.DeleteTime, s.NameLtId, s.SortIndex
FROM dbo.tb_Base_Supplier AS s
LEFT JOIN Categories AS c ON c.SupplierId = s.Id
LEFT JOIN LinkWinBase.dbo.tb_Basc_LangText AS n ON n.Id = s.NameLtId AND n.IsDeleted = 0
OUTER APPLY (
    SELECT MAX(CASE WHEN l.LangCode = 'en' THEN i.LangTextVal END) AS NameEn,
           MAX(CASE WHEN l.LangCode = 'ar' THEN i.LangTextVal END) AS NameLc
    FROM LinkWinBase.dbo.tb_Basc_LangTextItem AS i
    JOIN LinkWinBase.dbo.tb_Basc_Language AS l ON l.Id = i.LanguageId
    WHERE i.LangTextId = n.Id AND i.IsDeleted = 0 AND l.IsDeleted = 0
) AS tr
WHERE s.IsDeleted = 0 AND s.IsActived = 1;
GO

CREATE OR ALTER VIEW dbo.vw_Base_SuppCustAgent
AS
SELECT s.Id, s.Code, s.NameEn, s.NameCn, s.NameLc, s.CountryId, t.SuppType,
       s.Contact, s.Phone, s.WebUrl, s.Address, s.Remark, s.IsActived, s.NameLtId, s.SortIndex
FROM dbo.vw_Base_Supplier AS s
JOIN dbo.tb_Base_SuppType AS t ON t.SupplierId = s.Id
WHERE t.SuppType = 'CustAgent' AND t.IsDeleted = 0 AND t.IsActived = 1;
GO

CREATE OR ALTER VIEW dbo.vw_Base_SuppCustPort
AS
SELECT s.Id, s.Code, s.NameEn, s.NameCn, s.NameLc, s.CountryId, t.SuppType,
       s.Contact, s.Phone, s.WebUrl, s.Address, s.Remark, s.IsActived, s.NameLtId, s.SortIndex
FROM dbo.vw_Base_Supplier AS s
JOIN dbo.tb_Base_SuppType AS t ON t.SupplierId = s.Id
WHERE t.SuppType = 'CustPort' AND t.IsDeleted = 0 AND t.IsActived = 1;
GO

CREATE OR ALTER VIEW dbo.vw_Base_SuppShipping
AS
SELECT s.Id, s.Code, s.NameEn, s.NameCn, s.NameLc, s.CountryId, t.SuppType,
       s.Contact, s.Phone, s.WebUrl, s.Address, s.Remark, s.IsActived, s.NameLtId, s.SortIndex
FROM dbo.vw_Base_Supplier AS s
JOIN dbo.tb_Base_SuppType AS t ON t.SupplierId = s.Id
WHERE t.SuppType = 'Shipping' AND t.IsDeleted = 0 AND t.IsActived = 1;
GO

CREATE INDEX IX_tb_Base_SuppType_Type_Supplier
    ON dbo.tb_Base_SuppType (SuppType, SupplierId)
    WHERE IsDeleted = 0 AND IsActived = 1;

DROP INDEX IF EXISTS IX_tb_Base_Supplier_SuppType ON dbo.tb_Base_Supplier;

ALTER TABLE dbo.tb_Base_Supplier
    DROP COLUMN NameEn, NameCn, NameLc, SuppType;
GO

IF (SELECT COUNT_BIG(*) FROM dbo.vw_Base_Supplier) <> (
    SELECT COUNT_BIG(*) FROM dbo.tb_Base_Supplier WHERE IsDeleted = 0 AND IsActived = 1
)
    THROW 51002, N'供应商视图记录数异常。', 1;
GO

COMMIT TRANSACTION;
