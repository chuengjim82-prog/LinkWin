-- LinkWinBzss：产品服务费用按业务类型维护，ServItemId = 0 表示该类型下通用。
-- ServStatusId 关联缴费业务状态，NULL 表示不限定。先完成费用、服务目录及业务状态迁移。
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET LOCK_TIMEOUT 10000;
IF DB_NAME() <> 'LinkWinBzss' THROW 51500, 'Expected LinkWinBzss', 1;

BEGIN TRY
    BEGIN TRAN;
    -- 原列直接更名，保留必缴值、可空性和列说明。新旧列并存时禁止猜测覆盖。
    IF COL_LENGTH('dbo.tb_Base_Serv4ItemCost', 'IsNecessary') IS NOT NULL
    BEGIN
        IF COL_LENGTH('dbo.tb_Base_Serv4ItemCost', 'IsRequired') IS NOT NULL
            THROW 51504, 'Both IsNecessary and IsRequired exist on service costs', 1;
        EXEC sys.sp_rename N'dbo.tb_Base_Serv4ItemCost.IsNecessary', N'IsRequired', N'COLUMN';
    END;
    IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID('dbo.tb_Base_Serv4ItemCost')
        AND name='IsRequired' AND system_type_id=TYPE_ID('bit'))
        THROW 51505, 'Expected a bit column IsRequired on service costs', 1;

    IF COL_LENGTH('dbo.tb_Base_Serv4ItemCost', 'ServKindId') IS NULL
    BEGIN
        ALTER TABLE dbo.tb_Base_Serv4ItemCost ADD ServKindId int NULL;
        EXEC sys.sp_executesql N'
            UPDATE c SET ServKindId = s.ServKindId
            FROM dbo.tb_Base_Serv4ItemCost c
            JOIN dbo.tb_Base_Serv4Item s ON s.Id = c.ServItemId;
            IF EXISTS (SELECT 1 FROM dbo.tb_Base_Serv4ItemCost WHERE ServKindId IS NULL)
                THROW 51501, ''Cannot determine business kind for an existing cost'', 1;
            ALTER TABLE dbo.tb_Base_Serv4ItemCost ALTER COLUMN ServKindId int NOT NULL;';
        EXEC sys.sp_addextendedproperty @name=N'MS_Description', @value=N'业务类型ID',
            @level0type=N'SCHEMA', @level0name=N'dbo', @level1type=N'TABLE',
            @level1name=N'tb_Base_Serv4ItemCost', @level2type=N'COLUMN', @level2name=N'ServKindId';
    END;
    EXEC sys.sp_executesql N'
        IF EXISTS (
            SELECT 1 FROM dbo.tb_Base_Serv4ItemCost c
            LEFT JOIN dbo.tb_Base_Serv1Kind k ON k.Id = c.ServKindId
            LEFT JOIN dbo.tb_Base_Serv4Item s ON s.Id = c.ServItemId AND s.ServKindId = c.ServKindId
            WHERE k.Id IS NULL OR (c.ServItemId <> 0 AND s.Id IS NULL)
        ) THROW 51502, ''Invalid service cost scope'', 1;
        IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(''dbo.tb_Base_Serv4ItemCost'')
            AND name = ''IX_tb_Base_Serv4ItemCost_Scope'')
            CREATE INDEX IX_tb_Base_Serv4ItemCost_Scope
                ON dbo.tb_Base_Serv4ItemCost(ServKindId, IsDeleted, ServItemId, FeeItemId);';

    IF COL_LENGTH('dbo.tb_Base_Serv4ItemCost', 'ServStatusId') IS NULL
    BEGIN
        ALTER TABLE dbo.tb_Base_Serv4ItemCost ADD ServStatusId int NULL;
        EXEC sys.sp_addextendedproperty @name=N'MS_Description', @value=N'缴费业务状态ID（空表示不限定）',
            @level0type=N'SCHEMA', @level0name=N'dbo', @level1type=N'TABLE',
            @level1name=N'tb_Base_Serv4ItemCost', @level2type=N'COLUMN', @level2name=N'ServStatusId';
    END;

    -- 缴费业务状态由后端校验，视图保留原有关联。
    DECLARE @viewSql nvarchar(max)=N'CREATE OR ALTER VIEW dbo.vw_Base_Serv4ItemCost
AS
SELECT a.Id, a.ServKindId, a.ServItemId, a.FeeItemId, a.SortIndex, a.PayType, a.ServStatusId, a.IsRequired,
       a.Remark, a.IsDeleted, a.CreatorId, a.CreatorNic, a.CreateTime,
       a.UpdaterId, a.UpdaterNic, a.UpdateTime, a.DeleterId, a.DeleterNic, a.DeleteTime,
       ISNULL(b.Code, '''') AS ServItemCode, ISNULL(b.NameLtId, 0) AS ServItemNameLtId,
       b.SortIndex AS ServItemIndex, d.NameLtId AS ServStatusNameLtId, d.Statuss AS ServStatusCode,
       c.NameLtId AS FeeItemNameLtId, u.NameLtId AS FeeUnitNameLtId,
       c.SuppType, c.IsReimb, c.IsSale, c.IsBuy
FROM dbo.tb_Base_Serv4ItemCost AS a
LEFT JOIN dbo.tb_Base_Serv4Item AS b ON b.Id = a.ServItemId AND b.ServKindId = a.ServKindId
LEFT JOIN dbo.tb_Base_Serv6Status AS d ON d.Id = a.ServStatusId AND d.IsDeleted = 0
INNER JOIN dbo.tb_Finis_FeeItem AS c ON c.Id = a.FeeItemId
LEFT JOIN dbo.tb_Finis_FeeUnit AS u ON u.Id = c.FeeUnitId AND u.IsDeleted = 0
WHERE a.ServItemId = 0 OR b.Id IS NOT NULL;';
    IF COL_LENGTH('dbo.tb_Base_Serv4Item','NameLtCn') IS NOT NULL
        SET @viewSql=REPLACE(@viewSql,N'FROM dbo.tb_Base_Serv4ItemCost AS a',
            N'      ,b.NameLtCn AS ServItemNameLtCn,d.NameLtCn AS ServStatusNameLtCn,
             c.NameLtCn AS FeeItemNameLtCn,u.NameLtCn AS FeeUnitNameLtCn
FROM dbo.tb_Base_Serv4ItemCost AS a');
    EXEC sys.sp_executesql @viewSql;
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK;
    THROW;
END CATCH;
