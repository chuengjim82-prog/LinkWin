-- LinkWinBzss：按业务类型维护服务附件，ServItemId = 0 为该业务类型的通用模板。
-- 先完成基础服务和业务状态定义迁移，再执行此脚本，随后更新 Bzss API。
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET LOCK_TIMEOUT 10000;
IF DB_NAME() <> 'LinkWinBzss' THROW 51520, 'Expected LinkWinBzss', 1;

BEGIN TRY
    BEGIN TRAN;
    IF COL_LENGTH('dbo.tb_Base_Serv4ItemAttn', 'ServKindId') IS NULL
    BEGIN
        ALTER TABLE dbo.tb_Base_Serv4ItemAttn ADD ServKindId int NULL;
        EXEC sys.sp_addextendedproperty @name=N'MS_Description', @value=N'业务类型ID',
            @level0type=N'SCHEMA', @level0name=N'dbo', @level1type=N'TABLE',
            @level1name=N'tb_Base_Serv4ItemAttn', @level2type=N'COLUMN', @level2name=N'ServKindId';
    END;
    IF COL_LENGTH('dbo.tb_Base_Serv4ItemAttn', 'ServStatusId') IS NULL
    BEGIN
        ALTER TABLE dbo.tb_Base_Serv4ItemAttn ADD ServStatusId int NULL;
        EXEC sys.sp_addextendedproperty @name=N'MS_Description', @value=N'附件业务状态ID（空表示不限定）',
            @level0type=N'SCHEMA', @level0name=N'dbo', @level1type=N'TABLE',
            @level1name=N'tb_Base_Serv4ItemAttn', @level2type=N'COLUMN', @level2name=N'ServStatusId';
    END;
    EXEC sys.sp_executesql N'
        UPDATE a SET ServKindId = s.ServKindId
        FROM dbo.tb_Base_Serv4ItemAttn a
        JOIN dbo.tb_Base_Serv4Item s ON s.Id = a.ServItemId
        WHERE a.ServKindId IS NULL;
        IF EXISTS (
            SELECT 1 FROM dbo.tb_Base_Serv4ItemAttn a
            LEFT JOIN dbo.tb_Base_Serv1Kind k ON k.Id = a.ServKindId
            LEFT JOIN dbo.tb_Base_Serv4Item s ON s.Id = a.ServItemId AND s.ServKindId = a.ServKindId
            WHERE k.Id IS NULL OR a.ServKindId <= 0 OR (a.ServItemId <> 0 AND s.Id IS NULL)
        ) THROW 51521, ''Cannot determine valid business kind for service attachment'', 1;
        IF COLUMNPROPERTY(OBJECT_ID(''dbo.tb_Base_Serv4ItemAttn''),''ServKindId'',''AllowsNull'') = 1
            ALTER TABLE dbo.tb_Base_Serv4ItemAttn ALTER COLUMN ServKindId int NOT NULL;

        -- 业务类型与上传状态由后端校验，保留范围查询索引。
        IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(''dbo.tb_Base_Serv4ItemAttn'')
            AND name = ''IX_tb_Base_Serv4ItemAttn_Scope'')
            CREATE INDEX IX_tb_Base_Serv4ItemAttn_Scope
                ON dbo.tb_Base_Serv4ItemAttn(ServKindId, IsDeleted, ServItemId, SortIndex);';
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK;
    THROW;
END CATCH;
