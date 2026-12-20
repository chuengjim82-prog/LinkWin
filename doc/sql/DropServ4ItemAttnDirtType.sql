-- LinkWinBzss：删除产品服务附件模板和订单附件的“收集/存入”列。
SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF OBJECT_ID(N'dbo.tb_Base_Serv4ItemAttn', N'U') IS NULL
    THROW 51000, N'未找到产品服务附件模板表，请核对数据库。', 1;
IF COL_LENGTH(N'dbo.tb_Base_Serv4ItemAttn', N'DirtType') IS NOT NULL
    ALTER TABLE dbo.tb_Base_Serv4ItemAttn DROP COLUMN DirtType;
IF OBJECT_ID(N'dbo.tb_Order_ServiceAttn', N'U') IS NULL
    THROW 51000, N'未找到订单附件表，请核对数据库。', 1;
IF COL_LENGTH(N'dbo.tb_Order_ServiceAttn', N'DirtType') IS NOT NULL
    ALTER TABLE dbo.tb_Order_ServiceAttn DROP COLUMN DirtType;
COMMIT TRANSACTION;
