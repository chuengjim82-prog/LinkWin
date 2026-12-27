-- 提单海关名称下拉取自 vw_Base_SuppCustoms，保存供应商 Id。
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBzss' THROW 51000,'Expected LinkWinBzss',1;
BEGIN TRY
    BEGIN TRAN;
    IF COL_LENGTH('dbo.tb_Order_Waybill','CustomsId') IS NULL
        ALTER TABLE dbo.tb_Order_Waybill ADD CustomsId int NULL;
    IF COL_LENGTH('dbo.vw_Order_BaseInfoHy','CustomsId') IS NULL
    BEGIN
        DECLARE @view nvarchar(max)=OBJECT_DEFINITION(OBJECT_ID('dbo.vw_Order_BaseInfoHy'));
        SET @view=REPLACE(REPLACE(@view,N'CREATE VIEW',N'ALTER VIEW'),N'w.CustomsPortId,',N'w.CustomsPortId, w.CustomsId,');
        EXEC sys.sp_executesql @view;
    END;
    IF (SELECT COUNT(*) FROM sys.columns WHERE object_id IN
        (OBJECT_ID('dbo.tb_Order_Waybill'),OBJECT_ID('dbo.vw_Order_BaseInfoHy'))
        AND name='CustomsId' AND TYPE_NAME(user_type_id)='int' AND is_nullable=1)<>2
        THROW 51001,'CustomsId verification failed',1;
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
SELECT OBJECT_NAME(object_id),name,TYPE_NAME(user_type_id),is_nullable FROM sys.columns
WHERE object_id IN (OBJECT_ID('dbo.tb_Order_Waybill'),OBJECT_ID('dbo.vw_Order_BaseInfoHy')) AND name='CustomsId';
