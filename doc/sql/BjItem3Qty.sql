-- 在 LinkWinBzss 上执行。只重命名对象，保留表数据、标识值、索引定义及权限。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME() <> N'LinkWinBzss' THROW 51000, N'请切换到 LinkWinBzss', 1;

DECLARE @tables TABLE (OldName sysname PRIMARY KEY, NewName sysname);
INSERT @tables VALUES
    (N'tb_FinsCg_BjTplItemDet', N'tb_FinsCg_BjTplItem3Qty'),
    (N'tb_FinsXs_BjTplItemDet', N'tb_FinsXs_BjTplItem3Qty'),
    (N'tb_FinsCg_BjItemDet', N'tb_FinsCg_BjItem3Qty'),
    (N'tb_FinsXs_BjItemDet', N'tb_FinsXs_BjItem3Qty');

BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @old sysname, @new sysname, @id int, @path nvarchar(776), @name sysname;
    WHILE EXISTS (SELECT 1 FROM @tables)
    BEGIN
        SELECT TOP (1) @old = OldName, @new = NewName FROM @tables ORDER BY OldName;
        DELETE FROM @tables WHERE OldName = @old;
        SET @path = N'dbo.' + QUOTENAME(@old);
        SET @id = OBJECT_ID(@path, 'U');
        IF @id IS NULL
        BEGIN
            IF OBJECT_ID(N'dbo.' + QUOTENAME(@new), 'U') IS NULL
                THROW 51001, N'报价阶梯价表缺失', 1;
            CONTINUE;
        END;
        IF OBJECT_ID(N'dbo.' + QUOTENAME(@new)) IS NOT NULL
            THROW 51002, N'新旧表名同时存在，已停止迁移', 1;
        IF EXISTS (SELECT 1 FROM sys.sql_expression_dependencies WHERE referenced_id = @id)
            THROW 51003, N'请先检查引用旧表的数据库对象', 1;
        EXEC sys.sp_rename @path, @new, N'OBJECT';
        IF ISNULL(OBJECT_ID(N'dbo.' + QUOTENAME(@new), 'U'), -1) <> @id
            THROW 51004, N'重命名后对象编号不一致', 1;

        -- 重命名主键约束时 SQL Server 会同步更名其索引。
        IF EXISTS (SELECT 1 FROM sys.key_constraints WHERE parent_object_id = @id AND name = N'PK_' + UPPER(@old))
        BEGIN
            SET @path = N'dbo.' + QUOTENAME(N'PK_' + UPPER(@old));
            SET @name = N'PK_' + UPPER(@new);
            EXEC sys.sp_rename @path, @name, N'OBJECT';
        END;

        -- 按真实键列重命名单列索引，兼顾采购模板上误用销售前缀的两个历史名称。
        DECLARE ix CURSOR LOCAL STATIC FOR
            SELECT N'dbo.' + QUOTENAME(@new) + N'.' + QUOTENAME(i.name),
                   N'IX_' + @new + N'_' + COL_NAME(@id, c.column_id)
            FROM sys.indexes i
            JOIN sys.index_columns c ON c.object_id = i.object_id AND c.index_id = i.index_id
            WHERE i.object_id = @id AND c.key_ordinal = 1 AND i.is_primary_key = 0
              AND (LEFT(i.name, LEN(@old) + 4) = N'IX_' + @old + N'_'
                   OR (@old = N'tb_FinsCg_BjTplItemDet' AND i.name = N'IX_tb_FinsXs_BjTplItem_IsDeleted'))
              AND NOT EXISTS (SELECT 1 FROM sys.index_columns k
                              WHERE k.object_id = @id AND k.index_id = i.index_id AND k.key_ordinal > 1);
        OPEN ix;
        FETCH NEXT FROM ix INTO @path, @name;
        WHILE @@FETCH_STATUS = 0
        BEGIN
            EXEC sys.sp_rename @path, @name, N'INDEX';
            FETCH NEXT FROM ix INTO @path, @name;
        END;
        CLOSE ix;
        DEALLOCATE ix;
    END;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
