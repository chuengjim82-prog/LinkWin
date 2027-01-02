-- Existing installations only. Preserve table IDs, grants, indexes and receiver state.
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @message int=OBJECT_ID('dbo.tb_Msg_Message','U'), @receiver int=OBJECT_ID('dbo.tb_Msg_Receiver','U');
    IF @message IS NULL AND @receiver IS NULL AND OBJECT_ID('dbo.tb_Msgs_Message','U') IS NOT NULL
        AND OBJECT_ID('dbo.tb_Msgs_Receiver','U') IS NOT NULL
    BEGIN
        COMMIT;
        RETURN;
    END;
    IF @message IS NULL OR @receiver IS NULL OR OBJECT_ID('dbo.tb_Msgs_Message') IS NOT NULL
        OR OBJECT_ID('dbo.tb_Msgs_Receiver') IS NOT NULL
        THROW 51001,'Missing source tables or conflicting target names',1;

    -- Only change the two identifiers in known modules. Preserve deployment-specific logic.
    DECLARE @modules TABLE(seq int PRIMARY KEY, body nvarchar(max) NOT NULL);
    INSERT @modules
    SELECT CASE o.name WHEN 'usp_Msg_Send' THEN 1 ELSE 2 END,m.definition
    FROM sys.sql_modules m JOIN sys.objects o ON o.object_id=m.object_id
    WHERE o.schema_id=SCHEMA_ID('dbo') AND o.name IN ('usp_Msg_Send','vw_Msg_Inbox')
    UNION ALL
    SELECT CASE o.name WHEN 'usp_Order_DeliverMasar' THEN 3 WHEN 'tb_Order_MasarNotice' THEN 4 ELSE 5 END,m.definition
    FROM LinkWinBzss.sys.sql_modules m JOIN LinkWinBzss.sys.objects o ON o.object_id=m.object_id
    JOIN LinkWinBzss.sys.schemas s ON o.schema_id=s.schema_id
    WHERE s.name='dbo' AND o.name IN ('usp_Order_DeliverMasar','tb_Order_MasarNotice','tr_MasarNotice_Read');

    EXEC sys.sp_rename 'dbo.tb_Msg_Message','tb_Msgs_Message','OBJECT';
    EXEC sys.sp_rename 'dbo.tb_Msg_Receiver','tb_Msgs_Receiver','OBJECT';

    DECLARE @seq int,@sql nvarchar(max),@start int;
    WHILE EXISTS(SELECT 1 FROM @modules)
    BEGIN
        SELECT TOP(1) @seq=seq,@sql=body FROM @modules ORDER BY seq;
        SET @sql=REPLACE(REPLACE(@sql,'tb_Msg_Message','tb_Msgs_Message'),'tb_Msg_Receiver','tb_Msgs_Receiver');
        SET @start=CHARINDEX('CREATE ',@sql);
        IF @start>0 AND CHARINDEX('ALTER ',@sql) NOT BETWEEN 1 AND @start
            SET @sql=STUFF(@sql,@start,IIF(SUBSTRING(@sql,@start,16)='CREATE OR ALTER ',16,7),'ALTER ');
        IF @seq<=2 EXEC sys.sp_executesql @sql;
        ELSE EXEC LinkWinBzss.sys.sp_executesql @sql;
        DELETE @modules WHERE seq=@seq;
    END;

    IF ISNULL(OBJECT_ID('dbo.tb_Msgs_Message','U'),0)<>@message
        OR ISNULL(OBJECT_ID('dbo.tb_Msgs_Receiver','U'),0)<>@receiver
        OR EXISTS(SELECT 1 FROM sys.sql_modules WHERE definition LIKE '%tb[_]Msg[_]Message%' OR definition LIKE '%tb[_]Msg[_]Receiver%')
        OR EXISTS(SELECT 1 FROM LinkWinBzss.sys.sql_modules WHERE definition LIKE '%tb[_]Msg[_]Message%' OR definition LIKE '%tb[_]Msg[_]Receiver%')
        THROW 51002,'Unexpected object identity or remaining legacy dependency',1;
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
