-- 在 doc/sql 目录运行 sqlcmd -b -f 65001 -d LinkWinBzss -i FeeItemXs.sql。
-- 先完成 NameLtCn.sql。暂停旧版 API 的收支定义写入，迁移后同步更新业务 API 和前端。
:ON ERROR EXIT
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET LOCK_TIMEOUT 10000;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET NUMERIC_ROUNDABORT OFF;
IF DB_NAME()<>'LinkWinBzss' THROW 51630,N'请连接 LinkWinBzss。',1;
BEGIN TRANSACTION;
DECLARE @count bigint=(SELECT COUNT_BIG(*) FROM dbo.tb_Finis_FeeItemX WITH(TABLOCKX,HOLDLOCK));
IF EXISTS(SELECT 1 FROM dbo.tb_Finis_FeeItemX WHERE IsDeleted=0 GROUP BY ServKindId,FeeItemId HAVING COUNT(*)>1)
    THROW 51631,N'同一业务类型含重复收支项目，请先核对并合并。',1;
IF COL_LENGTH('dbo.tb_Finis_FeeItemX','ServTypeId') IS NOT NULL
BEGIN
    IF OBJECT_ID('dbo.tb_Finis_FeeItemXs') IS NOT NULL OR COL_LENGTH('dbo.tb_Finis_FeeItemX','IsCommon') IS NOT NULL
        THROW 51632,N'存在新旧两套子类字段，请先核对迁移状态。',1;
    CREATE TABLE dbo.tb_Finis_FeeItemXs(
        Id int IDENTITY(1,1) NOT NULL CONSTRAINT PK_tb_Finis_FeeItemXs PRIMARY KEY,
        FeeItemXId int NOT NULL,
        ServTypeId int NOT NULL,
        CONSTRAINT CK_tb_Finis_FeeItemXs_Positive CHECK(FeeItemXId>0 AND ServTypeId>0)
    );
    CREATE INDEX IX_tb_Finis_FeeItemXs_ServTypeId ON dbo.tb_Finis_FeeItemXs(ServTypeId,FeeItemXId);
    ALTER TABLE dbo.tb_Finis_FeeItemX ADD IsCommon bit NOT NULL CONSTRAINT DF_tb_Finis_FeeItemX_IsCommon DEFAULT(1);
    -- 动态批次让首次迁移和重复执行分别按当时的列定义编译。保留软删除行的原范围。
    EXEC sys.sp_executesql N'
        INSERT dbo.tb_Finis_FeeItemXs(FeeItemXId,ServTypeId)
            SELECT Id,ServTypeId FROM dbo.tb_Finis_FeeItemX WHERE ServTypeId<>0;
        UPDATE dbo.tb_Finis_FeeItemX SET IsCommon=0 WHERE ServTypeId<>0;
        IF EXISTS(SELECT Id,ServTypeId FROM dbo.tb_Finis_FeeItemX
            EXCEPT SELECT x.Id,ISNULL(s.ServTypeId,0) FROM dbo.tb_Finis_FeeItemX x
            LEFT JOIN dbo.tb_Finis_FeeItemXs s ON s.FeeItemXId=x.Id)
            THROW 51633,N''子类回填校验失败。'',1;';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'业务收支定义适用子类',N'SCHEMA',N'dbo',N'TABLE',N'tb_Finis_FeeItemXs';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'主键',N'SCHEMA',N'dbo',N'TABLE',N'tb_Finis_FeeItemXs',N'COLUMN',N'Id';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'业务收支定义ID',N'SCHEMA',N'dbo',N'TABLE',N'tb_Finis_FeeItemXs',N'COLUMN',N'FeeItemXId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'业务子类ID',N'SCHEMA',N'dbo',N'TABLE',N'tb_Finis_FeeItemXs',N'COLUMN',N'ServTypeId';
    EXEC sys.sp_addextendedproperty N'MS_Description',N'是否通用于当前业务类型的所有子类',N'SCHEMA',N'dbo',N'TABLE',N'tb_Finis_FeeItemX',N'COLUMN',N'IsCommon';
    ALTER TABLE dbo.tb_Finis_FeeItemX DROP COLUMN ServTypeId;
END;
IF COL_LENGTH('dbo.tb_Finis_FeeItemX','IsCommon') IS NULL OR OBJECT_ID('dbo.tb_Finis_FeeItemXs','U') IS NULL
    THROW 51634,N'缺少适用范围字段或子表。',1;
IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID('dbo.tb_Finis_FeeItemX') AND name='UX_tb_Finis_FeeItemX_ActiveKindFee')
    CREATE UNIQUE INDEX UX_tb_Finis_FeeItemX_ActiveKindFee ON dbo.tb_Finis_FeeItemX(ServKindId,FeeItemId) WHERE IsDeleted=0;
GO
:r FeeItemXsAudit.sql
GO
:r vw_Finis_FeeItemX.sql
GO
IF EXISTS(SELECT Id FROM dbo.vw_Finis_FeeItemX GROUP BY Id HAVING COUNT(*)<>1)
    OR EXISTS(SELECT Id FROM dbo.tb_Finis_FeeItemX EXCEPT SELECT Id FROM dbo.vw_Finis_FeeItemX)
    THROW 51637,N'业务收支定义视图行数不正确。',1;
COMMIT TRANSACTION;
