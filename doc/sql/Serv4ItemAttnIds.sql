-- LinkWinBzss：在 Serv4ItemAttnKind.sql 之后执行。只调整附件主键和基础服务编号。
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET LOCK_TIMEOUT 10000;
IF DB_NAME() <> 'LinkWinBzss' THROW 51530, 'Expected LinkWinBzss', 1;

BEGIN TRY
    BEGIN TRAN;
    DECLARE @table int = OBJECT_ID('dbo.tb_Base_Serv4ItemAttn', 'U');
    DECLARE @ids TABLE (Id bigint PRIMARY KEY, ServItemId bigint NOT NULL);
    INSERT @ids SELECT Id, ServItemId FROM dbo.tb_Base_Serv4ItemAttn WITH (TABLOCKX, HOLDLOCK);
    IF (SELECT COUNT(*) FROM sys.columns WHERE object_id = @table AND name IN ('Id','ServItemId')
        AND TYPE_NAME(user_type_id) IN ('bigint','int') AND is_nullable = 0
        AND is_identity = CASE WHEN name = 'Id' THEN 1 ELSE 0 END) <> 2
        THROW 51531, 'Unexpected attachment column definition', 1;

    IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = @table AND name IN ('Id','ServItemId')
        AND TYPE_NAME(user_type_id) = 'bigint')
    BEGIN
        DECLARE @last bigint = IDENT_CURRENT('dbo.tb_Base_Serv4ItemAttn');
        IF @last IS NULL OR TRY_CONVERT(int, @last + IDENT_INCR('dbo.tb_Base_Serv4ItemAttn')) IS NULL
            OR EXISTS (SELECT 1 FROM @ids WHERE TRY_CONVERT(int, Id) IS NULL OR TRY_CONVERT(int, ServItemId) IS NULL)
            THROW 51532, 'Attachment values or next identity exceed int range', 1;

        -- 只重建涉及目标列的标准索引，保留原名称、键顺序和文件组。
        DECLARE @drop nvarchar(max), @create nvarchar(max);
        DECLARE @indexes TABLE (name sysname, isPK bit, keysSql nvarchar(max), filegroupName sysname);
        INSERT @indexes
        SELECT i.name, i.is_primary_key, k.keysSql, f.name
        FROM sys.indexes i
        JOIN sys.filegroups f ON f.data_space_id = i.data_space_id
        CROSS APPLY (
            SELECT STRING_AGG(QUOTENAME(COL_NAME(ic.object_id, ic.column_id)), ',')
                WITHIN GROUP (ORDER BY ic.key_ordinal) AS keysSql
            FROM sys.index_columns ic WHERE ic.object_id = i.object_id AND ic.index_id = i.index_id
            HAVING MAX(CASE WHEN COL_NAME(ic.object_id, ic.column_id) IN ('Id','ServItemId') THEN 1 ELSE 0 END) = 1
                AND MAX(CONVERT(int,ic.is_descending_key)) = 0 AND MAX(CONVERT(int,ic.is_included_column)) = 0
        ) k
        WHERE i.object_id = @table AND (i.type=1 AND i.is_primary_key=1 OR i.type=2 AND i.is_unique=0)
            AND i.has_filter=0 AND i.is_disabled=0 AND i.fill_factor=0 AND i.is_padded=0 AND i.ignore_dup_key=0
            AND i.allow_row_locks=1 AND i.allow_page_locks=1 AND i.optimize_for_sequential_key=0
            AND NOT EXISTS (SELECT 1 FROM sys.partitions p WHERE p.object_id=@table AND p.index_id=i.index_id AND p.data_compression<>0)
            AND NOT EXISTS (SELECT 1 FROM sys.stats s WHERE s.object_id=@table AND s.stats_id=i.index_id AND s.no_recompute=1);

        IF NOT EXISTS (SELECT 1 FROM @indexes WHERE isPK=1 AND keysSql='[Id]')
            OR EXISTS (SELECT i.name FROM sys.indexes i JOIN sys.index_columns ic
                ON ic.object_id=i.object_id AND ic.index_id=i.index_id
                WHERE i.object_id=@table AND COL_NAME(ic.object_id,ic.column_id) IN ('Id','ServItemId')
                EXCEPT SELECT name FROM @indexes)
            THROW 51533, 'Unexpected attachment index definition', 1;
        SELECT @drop = STRING_AGG(CONVERT(nvarchar(max), CASE WHEN isPK=1
                THEN N'ALTER TABLE dbo.tb_Base_Serv4ItemAttn DROP CONSTRAINT '+QUOTENAME(name)
                ELSE N'DROP INDEX '+QUOTENAME(name)+N' ON dbo.tb_Base_Serv4ItemAttn' END), ';')
                WITHIN GROUP (ORDER BY isPK) FROM @indexes;
        SELECT @create = STRING_AGG(CASE WHEN isPK=1
                THEN N'ALTER TABLE dbo.tb_Base_Serv4ItemAttn ADD CONSTRAINT '+QUOTENAME(name)+N' PRIMARY KEY CLUSTERED'
                ELSE N'CREATE NONCLUSTERED INDEX '+QUOTENAME(name)+N' ON dbo.tb_Base_Serv4ItemAttn' END
                +N' ('+keysSql+N') ON '+QUOTENAME(filegroupName), ';')
                WITHIN GROUP (ORDER BY isPK DESC) FROM @indexes;
        EXEC sys.sp_executesql @drop;
        ALTER TABLE dbo.tb_Base_Serv4ItemAttn ALTER COLUMN Id int NOT NULL;
        ALTER TABLE dbo.tb_Base_Serv4ItemAttn ALTER COLUMN ServItemId int NOT NULL;
        EXEC sys.sp_executesql @create;

        IF IDENT_CURRENT('dbo.tb_Base_Serv4ItemAttn') <> @last
            OR EXISTS (SELECT name FROM @indexes EXCEPT SELECT name FROM sys.indexes WHERE object_id=@table)
            OR EXISTS (SELECT Id,ServItemId FROM @ids EXCEPT SELECT Id,ServItemId FROM dbo.tb_Base_Serv4ItemAttn)
            OR (SELECT COUNT_BIG(*) FROM @ids) <> (SELECT COUNT_BIG(*) FROM dbo.tb_Base_Serv4ItemAttn)
            THROW 51534, 'Attachment identity, index or data changed', 1;
    END;
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK;
    THROW;
END CATCH;
