-- LinkWinBzss 第二阶段。逆向恢复列宽时将 @Reverse 改成 1。
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET LOCK_TIMEOUT 5000;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET NUMERIC_ROUNDABORT OFF;
IF DB_NAME() <> N'LinkWinBzss' OR @@TRANCOUNT <> 0
    THROW 51000, 'Run in LinkWinBzss without an ambient transaction', 1;
DECLARE @Reverse bit = 0;
DECLARE @target sysname = CASE WHEN @Reverse=1 THEN 'bigint' ELSE 'int' END;
DECLARE @plan TABLE(tbl sysname, col sysname, PRIMARY KEY(tbl,col));
INSERT @plan VALUES
(N'tb_Base_Customer',N'SaleManId'),
(N'tb_Base_Customer',N'MercherId'),
(N'tb_OdrHy_Container',N'YardId'),
(N'tb_OdrHy_Container',N'ReturnYardId'),
(N'tb_Order_BaseInfo',N'SaleManId'),
(N'tb_Order_BaseInfo',N'OperatorId'),
(N'tb_Order_TrackingInfo',N'OperatorId'),
(N'tb_Order_Waybill',N'CarrierId'),
(N'tb_Order_Waybill',N'OriginPortId'),
(N'tb_Order_Waybill',N'DestPortId'),
(N'tb_Order_Waybill',N'CustomsPortId');

BEGIN TRY
    BEGIN TRANSACTION;
    IF EXISTS (
        SELECT 1 FROM @plan p
        LEFT JOIN sys.columns c ON c.object_id=OBJECT_ID('dbo.'+p.tbl,'U') AND c.name=p.col
        WHERE c.column_id IS NULL OR c.is_nullable<>1 OR c.is_computed=1
           OR TYPE_NAME(c.user_type_id) NOT IN ('int','bigint')
    ) THROW 51001, 'Unexpected reference column definition', 1;

    -- 通过每张表的主键逐行比较，保留 NULL 和原有编号。
    DECLARE @snapshot nvarchar(max), @ddl nvarchar(max);
    SELECT @snapshot=STRING_AGG(CONVERT(nvarchar(max),
        N'SELECT '+CONVERT(nvarchar(12),c.object_id)+N','+CONVERT(nvarchar(12),c.column_id)+
        N', CONVERT(bigint,'+CASE WHEN p.tbl='tb_Order_Waybill' THEN 'OrderId' ELSE 'Id' END+
        N'), CONVERT(bigint,'+QUOTENAME(p.col)+N') FROM dbo.'+QUOTENAME(p.tbl)+N' WITH (TABLOCKX,HOLDLOCK)'),
        N' UNION ALL ') WITHIN GROUP (ORDER BY p.tbl,p.col)
    FROM @plan p JOIN sys.columns c ON c.object_id=OBJECT_ID('dbo.'+p.tbl) AND c.name=p.col;
    CREATE TABLE #OriginalIds (obj int, col int, pk bigint, val bigint NULL, PRIMARY KEY(obj,col,pk));
    CREATE TABLE #MigratedIds (obj int, col int, pk bigint, val bigint NULL, PRIMARY KEY(obj,col,pk));
    INSERT #OriginalIds EXEC sys.sp_executesql @snapshot;
    IF @Reverse=0 AND EXISTS(SELECT 1 FROM #OriginalIds WHERE val NOT BETWEEN -2147483648 AND 2147483647)
        THROW 51002, 'ID outside SQL int range', 1;
    SELECT @ddl=STRING_AGG(CONVERT(nvarchar(max),N'ALTER TABLE dbo.'+QUOTENAME(p.tbl)+
        N' ALTER COLUMN '+QUOTENAME(p.col)+N' '+@target+N' NULL'),N';') WITHIN GROUP(ORDER BY p.tbl,p.col)
    FROM @plan p JOIN sys.columns c ON c.object_id=OBJECT_ID('dbo.'+p.tbl) AND c.name=p.col
    WHERE TYPE_NAME(c.user_type_id)<>@target;
    IF @ddl IS NOT NULL EXEC sys.sp_executesql @ddl;
    EXEC sys.sp_refreshview N'dbo.vw_Order_BaseInfoHy';
    IF (SELECT COUNT(*) FROM @plan p JOIN sys.columns c ON c.object_id=OBJECT_ID('dbo.'+p.tbl)
        AND c.name=p.col AND TYPE_NAME(c.user_type_id)=@target AND c.is_nullable=1)<>11
        THROW 51003, 'Column verification failed', 1;
    IF (SELECT COUNT(*) FROM sys.columns WHERE object_id=OBJECT_ID('dbo.vw_Order_BaseInfoHy')
        AND name IN ('SaleManId','OperatorId','CarrierId','OriginPortId','DestPortId','CustomsPortId')
        AND TYPE_NAME(user_type_id)=@target)<>6
        THROW 51004, 'View metadata verification failed', 1;
    INSERT #MigratedIds EXEC sys.sp_executesql @snapshot;
    IF EXISTS(SELECT * FROM #OriginalIds EXCEPT SELECT * FROM #MigratedIds)
        OR EXISTS(SELECT * FROM #MigratedIds EXCEPT SELECT * FROM #OriginalIds)
        THROW 51005, 'Row or ID mismatch', 1;
    DROP TABLE #OriginalIds, #MigratedIds;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
