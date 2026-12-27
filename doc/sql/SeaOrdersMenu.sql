-- 菜单初始化依赖 MenuSeed.sql。保留已维护的名称、译文和权限。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
BEGIN TRAN;
IF OBJECT_ID('dbo.usp_LinkWinSeedMenu','P') IS NULL THROW 51110,'Install MenuSeed.sql first',1;
EXEC dbo.usp_LinkWinSeedMenu 'BZSS',NULL,'bzss.orders',
    N'订单管理',N'Orders',N'إدارة الطلبات',
    'FileTextOutlined',NULL,NULL,1;
EXEC dbo.usp_LinkWinSeedMenu 'BZSS','bzss.orders','bzss.sea-orders',
    N'海运订单',N'Sea Freight Orders',N'طلبات الشحن البحري',
    'ContainerOutlined','/order/sea-order',NULL,1;
COMMIT;
