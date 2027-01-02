-- 在 LinkWinFmis 执行。保留表对象、记录、自增值、主键及索引。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinFmis' THROW 51100, N'请连接 LinkWinFmis 执行', 1;

BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @old int = OBJECT_ID(N'dbo.tb_Bzss_AccountFund', N'U'),
            @target int = OBJECT_ID(N'dbo.tb_Base_AccountFund', N'U');
    IF @old IS NULL AND @target IS NULL THROW 51101, N'未找到资金账户表', 1;
    IF @old IS NOT NULL
    BEGIN
        IF OBJECT_ID(N'dbo.tb_Base_AccountFund') IS NOT NULL THROW 51102, N'新旧表名同时存在，已停止', 1;
        -- 本表筛选索引和 CHECK 约束按列 ID 关联，随表保留。
        IF EXISTS (SELECT 1 FROM sys.sql_expression_dependencies d
            WHERE d.referenced_id=@old AND d.referencing_id<>@old
              AND NOT EXISTS (SELECT 1 FROM sys.check_constraints c
                  WHERE c.object_id=d.referencing_id AND c.parent_object_id=@old))
            THROW 51103, N'存在依赖资金账户表的对象，请先核对', 1;
        EXEC sys.sp_rename N'dbo.tb_Bzss_AccountFund', N'tb_Base_AccountFund', N'OBJECT';
        SET @target = OBJECT_ID(N'dbo.tb_Base_AccountFund', N'U');
        IF @target IS NULL OR @target <> @old THROW 51104, N'资金账户表标识校验失败', 1;
    END;
    IF EXISTS (SELECT 1 FROM sys.key_constraints WHERE parent_object_id=@target AND name=N'PK_TB_BZSS_ACCOUNTFUND')
        EXEC sys.sp_rename N'dbo.PK_TB_BZSS_ACCOUNTFUND', N'PK_TB_BASE_ACCOUNTFUND', N'OBJECT';
    IF EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=@target AND name=N'IX_tb_Bzss_AccountFund_IsDeleted')
        EXEC sys.sp_rename N'dbo.tb_Base_AccountFund.IX_tb_Bzss_AccountFund_IsDeleted',
            N'IX_tb_Base_AccountFund_IsDeleted', N'INDEX';
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
