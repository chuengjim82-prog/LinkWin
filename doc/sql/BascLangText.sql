-- 已废弃的三表草案，请勿执行。正式方案使用 LinkWinBase 的四张表及 LanguageSetup.sql。
THROW 51000, 'Obsolete schema. Use LinkWinBase and LanguageSetup.sql.', 1;
-- SQL Server 单批次运行。初始化审计身份暂定为 0 / system，部署前按实际账号调整。
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET NUMERIC_ROUNDABORT OFF;

IF DB_NAME() <> N'LinkWinBzss' THROW 51000, 'Expected LinkWinBzss', 1;
IF EXISTS (SELECT 1 FROM sys.objects WHERE schema_id = SCHEMA_ID('dbo')
    AND name IN ('tb_Basc_Language', 'tb_Basc_LangText', 'tb_Basc_LangTextItem'))
    THROW 51001, 'Target object already exists', 1;

BEGIN TRANSACTION;

-- 语言代码按 BCP 47 录入，应用层规范化。停用只影响可选语言，保留历史译文。
CREATE TABLE dbo.tb_Basc_Language (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    LangCode varchar(64) COLLATE Latin1_General_100_CI_AS NOT NULL UNIQUE,
    NativeName nvarchar(100) NOT NULL,
    IsRtl bit NOT NULL DEFAULT (0),
    IsActived bit NOT NULL DEFAULT (1),
    SortIndex int NOT NULL DEFAULT (0),
    IsDeleted bit NOT NULL DEFAULT (0),
    CreatorId bigint NOT NULL,
    CreatorNic varchar(50) NOT NULL,
    CreateTime datetime NOT NULL DEFAULT (GETDATE()),
    UpdaterId bigint NULL,
    UpdaterNic varchar(50) NULL,
    UpdateTime datetime NULL,
    DeleterId bigint NULL,
    DeleterNic varchar(50) NULL,
    DeleteTime datetime NULL,
    CHECK (LEN(LTRIM(RTRIM(LangCode))) > 0 AND LEN(LTRIM(RTRIM(NativeName))) > 0)
);

-- 每个业务记录的每个多语言字段独立创建一组，禁止按相同文字合并。
CREATE TABLE dbo.tb_Basc_LangText (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    DefaultLanguageId bigint NOT NULL REFERENCES dbo.tb_Basc_Language(Id),
    IsDeleted bit NOT NULL DEFAULT (0),
    CreatorId bigint NOT NULL,
    CreatorNic varchar(50) NOT NULL,
    CreateTime datetime NOT NULL DEFAULT (GETDATE()),
    UpdaterId bigint NULL,
    UpdaterNic varchar(50) NULL,
    UpdateTime datetime NULL,
    DeleterId bigint NULL,
    DeleterNic varchar(50) NULL,
    DeleteTime datetime NULL
);

-- 缺少翻译时不建行。每个文本组每种语言最多一条有效译文。
CREATE TABLE dbo.tb_Basc_LangTextItem (
    Id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    LangTextId bigint NOT NULL REFERENCES dbo.tb_Basc_LangText(Id),
    LanguageId bigint NOT NULL REFERENCES dbo.tb_Basc_Language(Id),
    TextValue nvarchar(500) NOT NULL CHECK (LEN(LTRIM(RTRIM(TextValue))) > 0),
    IsDeleted bit NOT NULL DEFAULT (0),
    CreatorId bigint NOT NULL,
    CreatorNic varchar(50) NOT NULL,
    CreateTime datetime NOT NULL DEFAULT (GETDATE()),
    UpdaterId bigint NULL,
    UpdaterNic varchar(50) NULL,
    UpdateTime datetime NULL,
    DeleterId bigint NULL,
    DeleterNic varchar(50) NULL,
    DeleteTime datetime NULL
);

CREATE UNIQUE INDEX UX_LangTextItem_Active
    ON dbo.tb_Basc_LangTextItem (LangTextId, LanguageId)
    INCLUDE (TextValue) WHERE IsDeleted = 0;

INSERT dbo.tb_Basc_Language (LangCode, NativeName, IsRtl, SortIndex, CreatorId, CreatorNic)
VALUES ('zh', N'中文', 0, 10, 0, 'system'),
       ('en', N'English', 0, 20, 0, 'system'),
       ('ar', N'العربية', 1, 30, 0, 'system');

COMMIT TRANSACTION;

/*
接入计划（以下示例不执行）
1. 四张表 tb_Basc_OptionKind、tb_Basc_OptionItem、tb_Finis_FeeItem、tb_Finis_FeeUnit
   分别新增可空 NameId，建立外键及各表内唯一索引。以费用项目为例：
ALTER TABLE dbo.tb_Finis_FeeItem ADD NameId bigint NULL REFERENCES dbo.tb_Basc_LangText(Id);
-- 该列创建后另起批次建索引
CREATE UNIQUE INDEX UX_FeeItem_NameId ON dbo.tb_Finis_FeeItem(NameId) WHERE NameId IS NOT NULL;

2. 在暂停写入或双写期间逐行回填。按 LangCode 查语言 ID，中文作为默认语言。
   保存业务记录、文本组及译文须在同一事务内完成。应用层保证默认译文存在且非空，
   禁止删除默认译文或停用仍作默认的语言。删除业务记录时同步软删除独占组及明细。
   保留费用三语必填及长度限制。空译文、超长值等异常先核对，禁止静默截断。
3. 对照旧列逐行验值，确认无空关联后将 NameId 改为 NOT NULL。
   完成接口、视图、报表切换并验证后再另行清理旧列。

-- 示例：按指定语言显示，缺译时回退到本组默认语言。两者均缺失时保留业务行供排查。
DECLARE @LangCode varchar(64) = 'ar';
SELECT f.Id, COALESCE(t.TextValue, d.TextValue) AS DisplayName
FROM dbo.tb_Finis_FeeItem AS f
LEFT JOIN dbo.tb_Basc_LangText AS g ON g.Id = f.NameId AND g.IsDeleted = 0
LEFT JOIN dbo.tb_Basc_Language AS l ON l.LangCode = @LangCode AND l.IsActived = 1 AND l.IsDeleted = 0
LEFT JOIN dbo.tb_Basc_LangTextItem AS t ON t.LangTextId = g.Id AND t.LanguageId = l.Id AND t.IsDeleted = 0
LEFT JOIN dbo.tb_Basc_LangTextItem AS d ON d.LangTextId = g.Id AND d.LanguageId = g.DefaultLanguageId AND d.IsDeleted = 0
WHERE f.IsDeleted = 0;
*/
