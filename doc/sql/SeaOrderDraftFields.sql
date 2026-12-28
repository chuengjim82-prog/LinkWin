-- 允许海运订单暂存未填写的字段。已填写的柜号仍须在本单内唯一。
SET XACT_ABORT ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET ARITHABORT ON;
SET NUMERIC_ROUNDABORT OFF;
IF DB_NAME() <> N'LinkWinBzss' THROW 50001, N'请在 LinkWinBzss 执行', 1;

BEGIN TRANSACTION;
IF COLUMNPROPERTY(OBJECT_ID('dbo.tb_Order_BaseInfo'), 'OrderDate', 'AllowsNull') = 0
    ALTER TABLE dbo.tb_Order_BaseInfo ALTER COLUMN OrderDate datetime NULL;
IF COLUMNPROPERTY(OBJECT_ID('dbo.tb_Order_BaseInfo'), 'ServTypeId', 'AllowsNull') = 0
    ALTER TABLE dbo.tb_Order_BaseInfo ALTER COLUMN ServTypeId int NULL;
IF COLUMNPROPERTY(OBJECT_ID('dbo.tb_Order_BaseInfo'), 'ServNameId', 'AllowsNull') = 0
    ALTER TABLE dbo.tb_Order_BaseInfo ALTER COLUMN ServNameId int NULL;
IF COLUMNPROPERTY(OBJECT_ID('dbo.tb_Order_BaseInfo'), 'CustomerId', 'AllowsNull') = 0
    ALTER TABLE dbo.tb_Order_BaseInfo ALTER COLUMN CustomerId int NULL;
IF COLUMNPROPERTY(OBJECT_ID('dbo.tb_Order_BaseInfo'), 'CustAgentId', 'AllowsNull') = 0
    ALTER TABLE dbo.tb_Order_BaseInfo ALTER COLUMN CustAgentId int NULL;
IF COLUMNPROPERTY(OBJECT_ID('dbo.tb_OdrHy_GoodsInfo'), 'GoodsName', 'AllowsNull') = 0
    ALTER TABLE dbo.tb_OdrHy_GoodsInfo ALTER COLUMN GoodsName nvarchar(500) NULL;

IF COLUMNPROPERTY(OBJECT_ID('dbo.tb_OdrHy_Container'), 'ContainerNo', 'AllowsNull') = 0
BEGIN
    DROP INDEX UX_tb_OdrHy_Container_OrderId_ContainerNo ON dbo.tb_OdrHy_Container;
    ALTER TABLE dbo.tb_OdrHy_Container ALTER COLUMN ContainerNo nvarchar(64) NULL;
    CREATE UNIQUE INDEX UX_tb_OdrHy_Container_OrderId_ContainerNo
        ON dbo.tb_OdrHy_Container(OrderId,ContainerNo) WHERE IsDeleted=0 AND ContainerNo IS NOT NULL;
END;
IF OBJECT_ID('dbo.vw_Order_BaseInfoHy', 'V') IS NOT NULL
    EXEC sys.sp_refreshview N'dbo.vw_Order_BaseInfoHy';
COMMIT TRANSACTION;
