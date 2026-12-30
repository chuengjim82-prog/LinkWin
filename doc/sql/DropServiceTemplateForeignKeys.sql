-- LinkWinBzss。仅移除附件规则与费用的四个外键，允许重复执行。
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET LOCK_TIMEOUT 10000;
IF DB_NAME() <> 'LinkWinBzss' THROW 51660, 'Expected LinkWinBzss', 1;

BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @expected TABLE (fk sysname PRIMARY KEY, child sysname, col sysname, parent sysname);
    INSERT @expected VALUES
        ('FK_Serv4ItemAttn_Definition',           'tb_Base_Serv4ItemAttn', 'ServAttnId',   'tb_Base_Serv5Attn'),
        ('FK_tb_Base_Serv4ItemAttn_ServKindId',   'tb_Base_Serv4ItemAttn', 'ServKindId',   'tb_Base_Serv1Kind'),
        ('FK_tb_Base_Serv4ItemAttn_ServStatusId', 'tb_Base_Serv4ItemAttn', 'ServStatusId', 'tb_Base_Serv6Status'),
        ('FK_tb_Base_Serv4ItemCost_ServStatusId', 'tb_Base_Serv4ItemCost', 'ServStatusId', 'tb_Base_Serv6Status');

    -- 同名对象必须仍是清单指定的单列外键。
    IF EXISTS (
        SELECT 1 FROM @expected e
        JOIN sys.objects o ON o.schema_id = SCHEMA_ID('dbo') AND o.name = e.fk
        LEFT JOIN sys.foreign_key_columns c ON c.constraint_object_id = o.object_id
        WHERE c.constraint_object_id IS NULL OR c.constraint_column_id <> 1
           OR OBJECT_NAME(c.parent_object_id) <> e.child
           OR COL_NAME(c.parent_object_id, c.parent_column_id) <> e.col
           OR OBJECT_SCHEMA_NAME(c.referenced_object_id) <> 'dbo'
           OR OBJECT_NAME(c.referenced_object_id) <> e.parent
           OR COL_NAME(c.referenced_object_id, c.referenced_column_id) <> 'Id'
    ) THROW 51661, 'Unexpected service template constraint definition', 1;

    ALTER TABLE dbo.tb_Base_Serv4ItemAttn DROP CONSTRAINT IF EXISTS FK_Serv4ItemAttn_Definition;
    ALTER TABLE dbo.tb_Base_Serv4ItemAttn DROP CONSTRAINT IF EXISTS FK_tb_Base_Serv4ItemAttn_ServKindId;
    ALTER TABLE dbo.tb_Base_Serv4ItemAttn DROP CONSTRAINT IF EXISTS FK_tb_Base_Serv4ItemAttn_ServStatusId;
    ALTER TABLE dbo.tb_Base_Serv4ItemCost DROP CONSTRAINT IF EXISTS FK_tb_Base_Serv4ItemCost_ServStatusId;
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK;
    THROW;
END CATCH;
