-- LinkWinBzss 已有三列关联表时可单独执行。使用同一连接分批执行，遇错停止。
-- 旧表没有关联创建日志，沿用所属定义的创建信息。已删除的定义同步保留删除信息。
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
IF DB_NAME()<>'LinkWinBzss' OR OBJECT_ID('dbo.tb_Finis_FeeItemXs','U') IS NULL
    OR COL_LENGTH('dbo.tb_Finis_FeeItemX','IsCommon') IS NULL
    THROW 51650,N'请先确认业务库及收支定义子类表。',1;

BEGIN TRANSACTION;
DECLARE @parents bigint=(SELECT COUNT_BIG(*) FROM dbo.tb_Finis_FeeItemX WITH(TABLOCKX,HOLDLOCK));
DECLARE @links bigint=(SELECT COUNT_BIG(*) FROM dbo.tb_Finis_FeeItemXs WITH(TABLOCKX,HOLDLOCK));
DECLARE @auditColumns int=(SELECT COUNT(*) FROM sys.columns WHERE object_id=OBJECT_ID('dbo.tb_Finis_FeeItemXs')
    AND name IN ('IsDeleted','CreatorId','CreatorNic','CreateTime','UpdaterId','UpdaterNic','UpdateTime','DeleterId','DeleterNic','DeleteTime'));
IF @auditColumns NOT IN (0,10) THROW 51651,N'子类表审计字段不完整，请先核对。',1;
IF @auditColumns=0
BEGIN
    ALTER TABLE dbo.tb_Finis_FeeItemXs ADD
        IsDeleted bit NOT NULL CONSTRAINT DF_tb_Finis_FeeItemXs_IsDeleted DEFAULT(0),
        CreatorId int NULL, CreatorNic varchar(50) NULL, CreateTime datetime NULL,
        UpdaterId int NULL, UpdaterNic varchar(50) NULL, UpdateTime datetime NULL,
        DeleterId int NULL, DeleterNic varchar(50) NULL, DeleteTime datetime NULL;
    EXEC sys.sp_executesql N'
        UPDATE s SET IsDeleted=x.IsDeleted,CreatorId=x.CreatorId,CreatorNic=x.CreatorNic,CreateTime=x.CreateTime,
            DeleterId=CASE WHEN x.IsDeleted=1 THEN x.DeleterId END,
            DeleterNic=CASE WHEN x.IsDeleted=1 THEN x.DeleterNic END,
            DeleteTime=CASE WHEN x.IsDeleted=1 THEN x.DeleteTime END
        FROM dbo.tb_Finis_FeeItemXs s JOIN dbo.tb_Finis_FeeItemX x ON x.Id=s.FeeItemXId;
        IF EXISTS(SELECT 1 FROM dbo.tb_Finis_FeeItemXs WHERE CreatorId IS NULL OR CreatorNic IS NULL OR CreateTime IS NULL)
            THROW 51652,N''缺少所属收支定义或创建信息。'',1;
        ALTER TABLE dbo.tb_Finis_FeeItemXs ALTER COLUMN CreatorId int NOT NULL;
        ALTER TABLE dbo.tb_Finis_FeeItemXs ALTER COLUMN CreatorNic varchar(50) NOT NULL;
        ALTER TABLE dbo.tb_Finis_FeeItemXs ALTER COLUMN CreateTime datetime NOT NULL;';
    DECLARE @col sysname, @description nvarchar(50);
    DECLARE descriptions CURSOR LOCAL FAST_FORWARD FOR
        SELECT name,descr FROM (VALUES
            ('IsDeleted',N'是否删除'),('CreatorId',N'创建人'),('CreatorNic',N'创建人名'),('CreateTime',N'创建时间'),
            ('UpdaterId',N'更新人'),('UpdaterNic',N'更新人名'),('UpdateTime',N'更新时间'),
            ('DeleterId',N'删除人'),('DeleterNic',N'删除人名'),('DeleteTime',N'删除时间')) t(name,descr);
    OPEN descriptions;
    FETCH NEXT FROM descriptions INTO @col,@description;
    WHILE @@FETCH_STATUS=0
    BEGIN
        EXEC sys.sp_addextendedproperty N'MS_Description',@description,N'SCHEMA',N'dbo',N'TABLE',N'tb_Finis_FeeItemXs',N'COLUMN',@col;
        FETCH NEXT FROM descriptions INTO @col,@description;
    END;
    CLOSE descriptions;
    DEALLOCATE descriptions;
END;
GO
-- 仅限制有效关联，重新勾选时保留以前的删除记录。
IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID('dbo.tb_Finis_FeeItemXs') AND name='UX_tb_Finis_FeeItemXs_ActiveLink')
    CREATE UNIQUE INDEX UX_tb_Finis_FeeItemXs_ActiveLink ON dbo.tb_Finis_FeeItemXs(FeeItemXId,ServTypeId) WHERE IsDeleted=0;
IF OBJECT_ID('dbo.UQ_tb_Finis_FeeItemXs_Link','UQ') IS NOT NULL
    ALTER TABLE dbo.tb_Finis_FeeItemXs DROP CONSTRAINT UQ_tb_Finis_FeeItemXs_Link;
IF EXISTS(SELECT 1 FROM dbo.tb_Finis_FeeItemXs s
    LEFT JOIN dbo.tb_Finis_FeeItemX x ON x.Id=s.FeeItemXId
    LEFT JOIN dbo.tb_Base_Serv2Type t ON t.Id=s.ServTypeId
    WHERE x.Id IS NULL OR (s.IsDeleted=0 AND (x.IsDeleted=1 OR x.IsCommon=1
        OR t.Id IS NULL OR t.IsDeleted=1 OR t.ServKindId<>x.ServKindId)))
    THROW 51653,N'存在无效的业务收支子类关联。',1;
IF EXISTS(SELECT 1 FROM dbo.tb_Finis_FeeItemX x WHERE x.IsDeleted=0 AND x.IsCommon=0
    AND NOT EXISTS(SELECT 1 FROM dbo.tb_Finis_FeeItemXs s WHERE s.FeeItemXId=x.Id AND s.IsDeleted=0))
    THROW 51654,N'非通用收支定义缺少有效业务子类。',1;
COMMIT TRANSACTION;
