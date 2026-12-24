-- 菜单初始化依赖 MenuSeed.sql。保留已维护的名称、译文和权限。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
BEGIN TRAN;
IF OBJECT_ID('dbo.usp_LinkWinSeedMenu','P') IS NULL THROW 51110,'Install MenuSeed.sql first',1;
EXEC dbo.usp_LinkWinSeedMenu 'BZSS','bzss.serv','bzss.serv-statuses',
    N'产品服务状态',N'Service Statuses',N'حالات الخدمات',
    'CheckCircleOutlined','/serv4-item-statuses',50,0;
COMMIT;
