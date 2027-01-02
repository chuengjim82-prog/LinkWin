-- 菜单初始化依赖 MenuSeed.sql。保留已维护的名称、译文和权限。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
BEGIN TRAN;
IF OBJECT_ID('dbo.usp_LinkWinSeedMenu','P') IS NULL THROW 51110,'Install MenuSeed.sql first',1;
EXEC dbo.usp_LinkWinSeedMenu 'BASE',NULL,'home',
    N'首页',N'Home',N'الرئيسية',
    'HomeOutlined','/home',1,1;
EXEC dbo.usp_LinkWinSeedMenu 'BZSS',NULL,'bzss.home',
    N'首页',N'Home',N'الرئيسية',
    'HomeOutlined','/home',1,1;
IF EXISTS (SELECT 1 FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='FMIS' AND IsDeleted=0)
    EXEC dbo.usp_LinkWinSeedMenu 'FMIS',NULL,'fmis.home',
        N'首页',N'Home',N'الرئيسية',
        'HomeOutlined','/home',1,1;
COMMIT;
