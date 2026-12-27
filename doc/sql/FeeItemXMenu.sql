-- 菜单初始化依赖 MenuSeed.sql。保留已维护的名称、译文和权限。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
BEGIN TRAN;
IF OBJECT_ID('dbo.usp_LinkWinSeedMenu','P') IS NULL THROW 51110,'Install MenuSeed.sql first',1;
EXEC dbo.usp_LinkWinSeedMenu 'BZSS','bzss.serv','bzss.fee-item-x',
    N'业务收支项目',N'Business Income and Expense Items',N'بنود الإيرادات والمصروفات التشغيلية',
    'AccountBookOutlined','/finis/fee-item-x',60,0;
COMMIT;
