-- 在 Bzss 数据库运行。仅查询元数据，不读取业务明细或修改索引。
-- 每个索引一行。RowsApprox 是表的估算行数，IndexRows 是索引的估算行数。
WITH Targets(TableName) AS (
    SELECT n FROM (VALUES
        (N'tb_Order_BaseInfo'), (N'tb_Order_Waybill'), (N'tb_Order_Invoice'),
        (N'tb_OdrHy_Container'), (N'tb_OdrHy_GoodsInfo'), (N'tb_Order_ServiceAttn'),
        (N'tb_Order_ServiceCost'), (N'tb_Order_TrackingInfo'),
        (N'tb_Base_ConsigneeNo'), (N'tb_Base_Services')
    ) v(n)
), Counts AS (
    SELECT p.object_id,p.index_id,SUM(p.rows) AS Qty
    FROM sys.partitions p
    JOIN Targets t ON p.object_id=OBJECT_ID(N'dbo.'+t.TableName,N'U')
    GROUP BY p.object_id,p.index_id
)
SELECT DB_NAME() AS DatabaseName,t.TableName,base.Qty AS RowsApprox,
       i.name AS IndexName,i.type_desc AS IndexType,i.is_unique,i.is_disabled,
       k.KeyColumns,inc.IncludedColumns,i.filter_definition,
       idx.Qty AS IndexRows,STATS_DATE(i.object_id,i.index_id) AS StatsUpdated
FROM Targets t
LEFT JOIN sys.indexes i ON i.object_id=OBJECT_ID(N'dbo.'+t.TableName,N'U') AND i.is_hypothetical=0
LEFT JOIN Counts base ON base.object_id=i.object_id AND base.index_id IN (0,1)
LEFT JOIN Counts idx ON idx.object_id=i.object_id AND idx.index_id=i.index_id
OUTER APPLY (
    SELECT STRING_AGG(CONVERT(nvarchar(max),QUOTENAME(c.name))+
        CASE WHEN ic.is_descending_key=1 THEN N' DESC' ELSE N'' END,N', ')
        WITHIN GROUP (ORDER BY ic.key_ordinal) AS KeyColumns
    FROM sys.index_columns ic
    JOIN sys.columns c ON c.object_id=ic.object_id AND c.column_id=ic.column_id
    WHERE ic.object_id=i.object_id AND ic.index_id=i.index_id AND ic.key_ordinal>0
) k
OUTER APPLY (
    SELECT STRING_AGG(CONVERT(nvarchar(max),QUOTENAME(c.name)),N', ')
        WITHIN GROUP (ORDER BY ic.index_column_id) AS IncludedColumns
    FROM sys.index_columns ic
    JOIN sys.columns c ON c.object_id=ic.object_id AND c.column_id=ic.column_id
    WHERE ic.object_id=i.object_id AND ic.index_id=i.index_id AND ic.is_included_column=1
) inc
ORDER BY t.TableName,i.index_id;
