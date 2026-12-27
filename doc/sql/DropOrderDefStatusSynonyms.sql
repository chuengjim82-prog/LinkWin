-- 在 LinkWinBzss 执行。已完成 Serv5StatusMigration.sql 的环境用本脚本移除旧别名。
-- 仅删除指向本库 dbo 下指定对象的同义词，可重复执行。
SET XACT_ABORT ON;
SET NOCOUNT ON;
SET LOCK_TIMEOUT 10000;
IF DB_NAME()<>N'LinkWinBzss' THROW 51720,'Expected LinkWinBzss',1;

BEGIN TRY
    BEGIN TRAN;
    DECLARE @tableId int=OBJECT_ID(N'dbo.tb_Base_Serv5Status',N'U'),
            @viewId int=OBJECT_ID(N'dbo.vw_Base_Serv5Status',N'V');
    IF @tableId IS NULL OR @viewId IS NULL
        THROW 51721,'Missing status table or view',1;

    IF EXISTS (
        SELECT 1 FROM sys.objects o
        LEFT JOIN sys.synonyms s ON s.object_id=o.object_id
        WHERE o.schema_id=SCHEMA_ID(N'dbo') AND o.name IN (N'tb_Order_DefStatus',N'vw_Order_DefStatus')
          AND (s.object_id IS NULL OR s.base_object_name<>CASE o.name
              WHEN N'tb_Order_DefStatus' THEN N'[dbo].[tb_Base_Serv5Status]'
              ELSE N'[dbo].[vw_Base_Serv5Status]' END)
    ) THROW 51722,'Unexpected legacy object type or synonym target',1;

    IF EXISTS (SELECT 1 FROM sys.sql_expression_dependencies
               WHERE referenced_entity_name IN (N'tb_Order_DefStatus',N'vw_Order_DefStatus')
                 AND ISNULL(referenced_schema_name,N'dbo')=N'dbo'
                 AND ISNULL(referenced_database_name,DB_NAME())=DB_NAME())
        THROW 51723,'Legacy status names still referenced',1;

    DROP SYNONYM IF EXISTS dbo.vw_Order_DefStatus;
    DROP SYNONYM IF EXISTS dbo.tb_Order_DefStatus;

    IF ISNULL(OBJECT_ID(N'dbo.tb_Base_Serv5Status',N'U'),-1)<>@tableId
        OR ISNULL(OBJECT_ID(N'dbo.vw_Base_Serv5Status',N'V'),-1)<>@viewId
        THROW 51724,'Status objects changed unexpectedly',1;
    EXEC(N'SELECT TOP (0) Id FROM dbo.tb_Base_Serv5Status UNION ALL SELECT TOP (0) Id FROM dbo.vw_Base_Serv5Status');
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
