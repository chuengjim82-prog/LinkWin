-- 在 doc/sql 下用 sqlcmd -b -f 65001 -d LinkWinBzss -i BzssViewDataNames.sql 执行。
-- 先部署只读 NameLtId 的 Bzss 版本。所有批次必须使用同一连接，失败即停止。
:ON ERROR EXIT
SET XACT_ABORT ON;
SET NOCOUNT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
IF DB_NAME() <> 'LinkWinBzss' THROW 51100, N'请连接 LinkWinBzss。', 1;
IF ISNULL(HAS_PERMS_BY_NAME(DB_NAME(),'DATABASE','VIEW DEFINITION'),0) <> 1
    THROW 51101, N'无法完整检查依赖。', 1;
BEGIN TRANSACTION;
SELECT * INTO #BeforeNames FROM (
SELECT 'vw_Base_Supplier' AS SourceView, Id, NameLtId, COUNT_BIG(*) AS Qty FROM dbo.vw_Base_Supplier GROUP BY Id,NameLtId
UNION ALL
SELECT 'vw_Base_SuppCustAgent' AS SourceView, Id, NameLtId, COUNT_BIG(*) AS Qty FROM dbo.vw_Base_SuppCustAgent GROUP BY Id,NameLtId
UNION ALL
SELECT 'vw_Base_SuppCustoms' AS SourceView, Id, NameLtId, COUNT_BIG(*) AS Qty FROM dbo.vw_Base_SuppCustoms GROUP BY Id,NameLtId
UNION ALL
SELECT 'vw_Base_SuppShipping' AS SourceView, Id, NameLtId, COUNT_BIG(*) AS Qty FROM dbo.vw_Base_SuppShipping GROUP BY Id,NameLtId
UNION ALL
SELECT 'vw_Base_SuppCustPort' AS SourceView, Id, NameLtId, COUNT_BIG(*) AS Qty FROM dbo.vw_Base_SuppCustPort GROUP BY Id,NameLtId
UNION ALL
SELECT 'vw_Base_Serv6Status' AS SourceView, Id, NameLtId, COUNT_BIG(*) AS Qty FROM dbo.vw_Base_Serv6Status GROUP BY Id,NameLtId
) AS k;
GO
:r vw_Base_Supplier.sql
GO
:r vw_Base_SuppCustAgent.sql
GO
:r vw_Base_SuppCustoms.sql
GO
:r vw_Base_SuppShipping.sql
GO
:r vw_Base_SuppCustPort.sql
GO
:r vw_Base_Serv6Status.sql
GO

-- 已升级的环境先恢复六个视图的中文副本列，再核验业务关联。
IF COL_LENGTH('dbo.tb_Base_Supplier','NameLtCn') IS NOT NULL
BEGIN
:r NameLtCnViews.sql
END;
GO
SELECT * INTO #AfterNames FROM (
SELECT 'vw_Base_Supplier' AS SourceView, Id, NameLtId, COUNT_BIG(*) AS Qty FROM dbo.vw_Base_Supplier GROUP BY Id,NameLtId
UNION ALL
SELECT 'vw_Base_SuppCustAgent' AS SourceView, Id, NameLtId, COUNT_BIG(*) AS Qty FROM dbo.vw_Base_SuppCustAgent GROUP BY Id,NameLtId
UNION ALL
SELECT 'vw_Base_SuppCustoms' AS SourceView, Id, NameLtId, COUNT_BIG(*) AS Qty FROM dbo.vw_Base_SuppCustoms GROUP BY Id,NameLtId
UNION ALL
SELECT 'vw_Base_SuppShipping' AS SourceView, Id, NameLtId, COUNT_BIG(*) AS Qty FROM dbo.vw_Base_SuppShipping GROUP BY Id,NameLtId
UNION ALL
SELECT 'vw_Base_SuppCustPort' AS SourceView, Id, NameLtId, COUNT_BIG(*) AS Qty FROM dbo.vw_Base_SuppCustPort GROUP BY Id,NameLtId
UNION ALL
SELECT 'vw_Base_Serv6Status' AS SourceView, Id, NameLtId, COUNT_BIG(*) AS Qty FROM dbo.vw_Base_Serv6Status GROUP BY Id,NameLtId
) AS k;
IF EXISTS (SELECT * FROM #BeforeNames EXCEPT SELECT * FROM #AfterNames)
    OR EXISTS (SELECT * FROM #AfterNames EXCEPT SELECT * FROM #BeforeNames)
    THROW 51102, N'视图记录或名称关联发生变化。', 1;

IF EXISTS (
    SELECT 1 FROM sys.views v JOIN sys.columns c ON c.object_id=v.object_id
    WHERE v.schema_id=SCHEMA_ID('dbo') AND v.name IN ('vw_Base_Supplier','vw_Base_SuppCustAgent','vw_Base_SuppCustoms','vw_Base_SuppShipping','vw_Base_SuppCustPort','vw_Base_Serv6Status')
      AND c.name IN ('NameCn','NameEn','NameLc','Statust')
) THROW 51103, N'视图仍有派生名称列。', 1;

DECLARE @syn int=OBJECT_ID('dbo.tb_Basc_LangText','SN');
IF @syn IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT 1 FROM sys.synonyms WHERE object_id=@syn
        AND REPLACE(REPLACE(base_object_name,'[',''),']','')='LinkWinBase.dbo.tb_Basc_LangText')
        THROW 51104, N'同义词指向与预期不符。', 1;
    IF EXISTS (SELECT 1 FROM sys.sql_expression_dependencies WHERE referenced_id=@syn
               OR (referenced_database_name IS NULL AND referenced_entity_name='tb_Basc_LangText'))
        OR EXISTS (SELECT 1 FROM sys.sql_modules WHERE definition IS NULL OR definition LIKE '%tb[_]Basc[_]LangText%')
        THROW 51105, N'存在待核对的语言表引用或不可读定义。', 1;
    DROP SYNONYM dbo.tb_Basc_LangText;
END;
SELECT SourceView, SUM(Qty) AS RowsChecked FROM #AfterNames GROUP BY SourceView;
DROP TABLE #BeforeNames, #AfterNames;
COMMIT TRANSACTION;
