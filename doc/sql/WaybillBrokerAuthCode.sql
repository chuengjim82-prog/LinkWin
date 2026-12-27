-- 海运提单录入时必填，历史空值由用户在编辑时补选。
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBzss' THROW 51000, N'仅适用于 LinkWinBzss', 1;
BEGIN TRY
    BEGIN TRAN;
    IF COL_LENGTH('dbo.tb_Order_Waybill','BrokerAuthCode') IS NULL
        ALTER TABLE dbo.tb_Order_Waybill ADD BrokerAuthCode varchar(50) NULL;

    IF COL_LENGTH('dbo.tb_Order_BaseInfo','BrokerAuthCode') IS NOT NULL
    BEGIN
        EXEC(N'
            IF EXISTS (
                SELECT 1 FROM dbo.tb_Order_BaseInfo o WITH (UPDLOCK,HOLDLOCK)
                OUTER APPLY (
                    SELECT COUNT(*) cnt, MAX(w.BrokerAuthCode) code
                    FROM dbo.tb_Order_Waybill w WITH (UPDLOCK,HOLDLOCK)
                    WHERE w.OrderId=o.Id AND w.IsDeleted=0
                ) a
                WHERE o.BrokerAuthCode IS NOT NULL AND
                    (a.cnt<>1 OR (a.code IS NOT NULL AND CONVERT(varbinary(50),a.code)<>CONVERT(varbinary(50),o.BrokerAuthCode)))
            ) THROW 51001, N''旧授权码没有唯一对应的提单或与提单冲突'', 1;

            UPDATE w SET BrokerAuthCode=o.BrokerAuthCode
            FROM dbo.tb_Order_Waybill w JOIN dbo.tb_Order_BaseInfo o ON o.Id=w.OrderId
            WHERE w.IsDeleted=0 AND o.BrokerAuthCode IS NOT NULL AND w.BrokerAuthCode IS NULL;
        ');
        DECLARE @sql nvarchar(max)=OBJECT_DEFINITION(OBJECT_ID(N'dbo.vw_Order_BaseInfoHy'));
        IF @sql IS NULL OR CHARINDEX('o.BrokerAuthCode',@sql)=0
            THROW 51002, N'请核对海运订单视图定义', 1;
        SET @sql=REPLACE(REPLACE(@sql,N'CREATE VIEW',N'ALTER VIEW'),N'o.BrokerAuthCode',N'w.BrokerAuthCode');
        EXEC sys.sp_executesql @sql;
        ALTER TABLE dbo.tb_Order_BaseInfo DROP COLUMN BrokerAuthCode;
    END;
    EXEC(N'SELECT TOP (0) BrokerAuthCode FROM dbo.vw_Order_BaseInfoHy');
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK;
    THROW;
END CATCH;
