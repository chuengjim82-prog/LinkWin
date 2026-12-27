SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME()<>'LinkWinBzss' THROW 51530,'Expected LinkWinBzss',1;
BEGIN TRY
BEGIN TRAN;
IF COL_LENGTH('dbo.tb_Order_Waybill','ConsigneeAddress') IS NOT NULL OR COL_LENGTH('dbo.tb_Order_Waybill','VatNo') IS NOT NULL
BEGIN
 EXEC(N'IF EXISTS (
 SELECT 1 FROM dbo.tb_Order_Waybill w WITH(TABLOCKX,HOLDLOCK)
 LEFT JOIN dbo.tb_Base_Consignee c WITH(HOLDLOCK) ON c.Id=w.ConsigneeId AND c.IsDeleted=0
 WHERE (DATALENGTH(w.ConsigneeAddress)>0 AND CONVERT(varbinary(max),w.ConsigneeAddress)<>CONVERT(varbinary(max),ISNULL(CONVERT(nvarchar(max),c.Address),N'''')))
 OR (DATALENGTH(w.VatNo)>0 AND CONVERT(varbinary(max),w.VatNo)<>CONVERT(varbinary(max),ISNULL(CONVERT(nvarchar(max),c.CustVatNo),N''''))))
 THROW 51531,''Waybill includes values absent from consignee. Reconcile first.'',1;
 ALTER TABLE dbo.tb_Order_Waybill DROP COLUMN ConsigneeAddress,VatNo;');
END;
COMMIT;
END TRY BEGIN CATCH
 IF @@TRANCOUNT>0 ROLLBACK;
 THROW;
END CATCH;
