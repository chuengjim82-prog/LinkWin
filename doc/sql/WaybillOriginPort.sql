-- 起运港按提单原文保存。已有编号时先人工核对对应港名。
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBzss' THROW 51000,'Expected LinkWinBzss',1;
BEGIN TRY
    BEGIN TRAN;
    IF COL_LENGTH('dbo.tb_Order_Waybill','OriginPortId') IS NOT NULL
    BEGIN
        EXEC(N'IF EXISTS (SELECT 1 FROM dbo.tb_Order_Waybill WITH (TABLOCKX,HOLDLOCK) WHERE OriginPortId IS NOT NULL)
            THROW 51001,''Map existing origin port IDs before migration'',1;');
        EXEC sys.sp_rename 'dbo.tb_Order_Waybill.OriginPortId','OriginPortName','COLUMN';
        EXEC(N'ALTER TABLE dbo.tb_Order_Waybill ALTER COLUMN OriginPortName varchar(100) NULL');
        DECLARE @view nvarchar(max)=OBJECT_DEFINITION(OBJECT_ID('dbo.vw_Order_BaseInfoHy'));
        SET @view=REPLACE(REPLACE(@view,N'CREATE VIEW',N'ALTER VIEW'),N'w.OriginPortId',N'w.OriginPortName');
        EXEC sys.sp_executesql @view;
    END;
    IF (SELECT COUNT(*) FROM sys.columns WHERE object_id IN
        (OBJECT_ID('dbo.tb_Order_Waybill'),OBJECT_ID('dbo.vw_Order_BaseInfoHy'))
        AND name='OriginPortName' AND TYPE_NAME(user_type_id)='varchar' AND max_length=100 AND is_nullable=1)<>2
        THROW 51002,'OriginPortName verification failed',1;
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
SELECT OBJECT_NAME(object_id) AS ObjectName,name,TYPE_NAME(user_type_id) AS DataType,max_length
FROM sys.columns WHERE object_id IN (OBJECT_ID('dbo.tb_Order_Waybill'),OBJECT_ID('dbo.vw_Order_BaseInfoHy'))
AND name='OriginPortName';
