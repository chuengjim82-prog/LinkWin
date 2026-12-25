-- 报价明细与报价单主表统一使用币种编码。原数字 0 表示尚未设置。
SET XACT_ABORT ON;
IF DB_NAME() <> 'LinkWinBzss' THROW 50000, N'请连接 LinkWinBzss', 1;
BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @tables TABLE (name sysname PRIMARY KEY);
    INSERT @tables VALUES ('tb_FinsCg_BjItem'), ('tb_FinsCg_BjTplItem'),
                          ('tb_FinsXs_BjItem'), ('tb_FinsXs_BjTplItem');
    DECLARE @name sysname, @table nvarchar(260), @sql nvarchar(max);
    WHILE EXISTS (SELECT 1 FROM @tables)
    BEGIN
        SELECT TOP (1) @name = name FROM @tables ORDER BY name;
        DELETE FROM @tables WHERE name = @name;
        SET @table = N'dbo.' + QUOTENAME(@name);
        IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID(@table)
            AND name = 'Currency' AND TYPE_NAME(user_type_id) = 'varchar' AND max_length = 50 AND is_nullable = 0)
            CONTINUE;
        IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID(@table)
            AND name = 'Currency' AND TYPE_NAME(user_type_id) = 'decimal' AND is_nullable = 0)
            THROW 50001, N'币种字段与预期不符，已停止迁移', 1;
        SET @sql = N'IF EXISTS (SELECT 1 FROM ' + @table + N' WITH (TABLOCKX,HOLDLOCK) WHERE Currency <> 0)
            THROW 50002, N''存在非零币种，请先确认编码映射'', 1;
            ALTER TABLE ' + @table + N' ALTER COLUMN Currency varchar(50) NOT NULL;';
        EXEC sys.sp_executesql @sql;
        SET @sql = N'UPDATE ' + @table + N' SET Currency = '''' WHERE TRY_CONVERT(decimal(38,10), Currency) = 0;';
        EXEC sys.sp_executesql @sql;
    END;
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK;
    THROW;
END CATCH;
