-- 在 LinkWinBzss 中执行。请使用支持 GO 且遇错停止的客户端。
-- 旧 SuppType 列仅保留迁移前的值，新的分类读写均以关联表为准。
SET XACT_ABORT ON;
SET NOCOUNT ON;

IF DB_NAME() <> 'LinkWinBzss' OR OBJECT_ID('dbo.tb_Base_SuppType', 'U') IS NULL
    THROW 51000, N'请确认业务数据库及供应商类别表。', 1;

BEGIN TRANSACTION;

DECLARE @AppId int = (
    SELECT Id FROM LinkWinBase.dbo.tb_Auth_AppsInfo
    WHERE AppsCode = 'BZSS' AND IsDeleted = 0
);
DECLARE @AreaId int = (
    SELECT Id FROM LinkWinBase.dbo.tb_Basc_LangArea WITH (UPDLOCK, HOLDLOCK)
    WHERE AppsId = @AppId AND AreaCode = 'Base.Supplier' AND AreaType = 3 AND IsDeleted = 0
);

IF @AppId IS NULL
    THROW 51001, N'未找到业务系统。', 1;

IF @AreaId IS NULL
BEGIN
    INSERT INTO LinkWinBase.dbo.tb_Basc_LangArea
        (AppsId, ParentId, AreaType, AreaCode, AreaName, SortIndex, IsDeleted,
         CreatorId, CreatorNic, CreateTime)
    VALUES
        (@AppId, 0, 3, 'Base.Supplier', N'供应商', 0, 0, 0, 'Migration', GETUTCDATE());

    SET @AreaId = SCOPE_IDENTITY();
END;

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID('dbo.tb_Base_SuppType') AND name = 'UX_SuppType_Supplier_Type'
)
    CREATE UNIQUE INDEX UX_SuppType_Supplier_Type
        ON dbo.tb_Base_SuppType (SupplierId, SuppType)
        WHERE IsDeleted = 0;

IF EXISTS (
    SELECT 1 FROM sys.columns
    WHERE object_id = OBJECT_ID('dbo.tb_Base_Supplier') AND name = 'SuppType' AND is_nullable = 0
)
    ALTER TABLE dbo.tb_Base_Supplier ALTER COLUMN SuppType varchar(50) NULL;

-- 已取消的关联也算迁移过，重复执行不能恢复已移除的类别。
INSERT INTO dbo.tb_Base_SuppType
    (SupplierId, SuppType, IsActived, IsDeleted, CreatorId, CreatorNic, CreateTime,
     DeleterId, DeleterNic, DeleteTime)
SELECT s.Id, TRIM(s.SuppType), 1, s.IsDeleted, s.CreatorId, s.CreatorNic, s.CreateTime,
       s.DeleterId, s.DeleterNic, s.DeleteTime
FROM dbo.tb_Base_Supplier AS s WITH (UPDLOCK, HOLDLOCK)
WHERE NULLIF(TRIM(s.SuppType), '') IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM dbo.tb_Base_SuppType AS t
      WHERE t.SupplierId = s.Id AND t.SuppType = TRIM(s.SuppType)
  );

-- 只为尚未关联的记录初始化文本，不覆盖后续在语言管理中维护的译文。
DECLARE @NewNames TABLE (Id int PRIMARY KEY, TextCode varchar(100));

INSERT INTO LinkWinBase.dbo.tb_Basc_LangText
    (AreaId, TextCode, TextName, DefaultVal, SortIndex, IsDeleted, CreatorId, CreatorNic, CreateTime)
OUTPUT inserted.Id, inserted.TextCode INTO @NewNames
SELECT @AreaId, CONCAT('Name.', s.Id), CONCAT(N'供应商 ', s.Id), s.NameCn,
       ISNULL(s.SortIndex, 0), 0, s.CreatorId, s.CreatorNic, s.CreateTime
FROM dbo.tb_Base_Supplier AS s
WHERE s.NameLtId IS NULL AND s.IsDeleted = 0;

UPDATE s
SET NameLtId = n.Id
FROM dbo.tb_Base_Supplier AS s
JOIN @NewNames AS n ON n.TextCode = CONCAT('Name.', s.Id)
WHERE s.NameLtId IS NULL;

INSERT INTO LinkWinBase.dbo.tb_Basc_LangTextItem
    (LangTextId, LanguageId, LangTextVal, IsDeleted, CreatorId, CreatorNic, CreateTime)
SELECT n.Id, l.Id, v.Translation, 0, s.CreatorId, s.CreatorNic, s.CreateTime
FROM dbo.tb_Base_Supplier AS s
JOIN @NewNames AS n ON n.Id = s.NameLtId
CROSS APPLY (VALUES
    ('en', CONVERT(nvarchar(200), s.NameEn)),
    ('ar', CASE WHEN s.NameLc COLLATE Latin1_General_100_BIN2 LIKE N'%[ء-ي]%' THEN s.NameLc END)
) AS v(LangCode, Translation)
JOIN LinkWinBase.dbo.tb_Basc_Language AS l ON l.LangCode = v.LangCode AND l.IsDeleted = 0
WHERE NULLIF(TRIM(v.Translation), N'') IS NOT NULL;

IF EXISTS (
    SELECT 1
    FROM dbo.tb_Base_Supplier AS s
    LEFT JOIN LinkWinBase.dbo.tb_Basc_LangText AS t
        ON t.Id = s.NameLtId AND t.AreaId = @AreaId AND t.IsDeleted = 0
    WHERE s.IsDeleted = 0 AND t.Id IS NULL
)
    THROW 51002, N'存在未正确关联语言文本的供应商。', 1;
GO

-- 通用视图每家供应商一行。汇总编码仅用于展示，分类查询使用关联表。
CREATE OR ALTER VIEW dbo.vw_Base_Supplier
AS
WITH Categories AS (
    SELECT SupplierId, STRING_AGG(CONVERT(varchar(max), SuppType), ',')
           WITHIN GROUP (ORDER BY Id) AS SuppType
    FROM dbo.tb_Base_SuppType
    WHERE IsDeleted = 0 AND IsActived = 1
    GROUP BY SupplierId
)
SELECT s.Id, s.Code, s.NameEn, s.NameCn, s.NameLc, s.CountryId, c.SuppType,
       s.Contact, s.Phone, s.WebUrl, s.Address, s.Remark, s.IsActived, s.IsDeleted,
       s.CreatorId, s.CreatorNic, s.CreateTime, s.UpdaterId, s.UpdaterNic, s.UpdateTime,
       s.DeleterId, s.DeleterNic, s.DeleteTime, s.NameLtId, s.SortIndex
FROM dbo.tb_Base_Supplier AS s
LEFT JOIN Categories AS c ON c.SupplierId = s.Id
WHERE s.IsDeleted = 0 AND s.IsActived = 1;
GO

CREATE OR ALTER VIEW dbo.vw_Base_SuppCustAgent
AS
SELECT s.Id, s.Code, s.NameEn, s.NameCn, s.NameLc, s.CountryId, t.SuppType,
       s.Contact, s.Phone, s.WebUrl, s.Address, s.Remark, s.IsActived, s.NameLtId, s.SortIndex
FROM dbo.tb_Base_Supplier AS s
JOIN dbo.tb_Base_SuppType AS t ON t.SupplierId = s.Id
WHERE s.IsDeleted = 0 AND s.IsActived = 1
  AND t.IsDeleted = 0 AND t.IsActived = 1
  AND t.SuppType = 'CustAgent';
GO

CREATE OR ALTER VIEW dbo.vw_Base_SuppCustPort
AS
SELECT s.Id, s.Code, s.NameEn, s.NameCn, s.NameLc, s.CountryId, t.SuppType,
       s.Contact, s.Phone, s.WebUrl, s.Address, s.Remark, s.IsActived, s.NameLtId, s.SortIndex
FROM dbo.tb_Base_Supplier AS s
JOIN dbo.tb_Base_SuppType AS t ON t.SupplierId = s.Id
WHERE s.IsDeleted = 0 AND s.IsActived = 1
  AND t.IsDeleted = 0 AND t.IsActived = 1
  AND t.SuppType = 'CustPort';
GO

CREATE OR ALTER VIEW dbo.vw_Base_SuppShipping
AS
SELECT s.Id, s.Code, s.NameEn, s.NameCn, s.NameLc, s.CountryId, t.SuppType,
       s.Contact, s.Phone, s.WebUrl, s.Address, s.Remark, s.IsActived, s.NameLtId, s.SortIndex
FROM dbo.tb_Base_Supplier AS s
JOIN dbo.tb_Base_SuppType AS t ON t.SupplierId = s.Id
WHERE s.IsDeleted = 0 AND s.IsActived = 1
  AND t.IsDeleted = 0 AND t.IsActived = 1
  AND t.SuppType = 'Shipping';
GO

COMMIT TRANSACTION;
