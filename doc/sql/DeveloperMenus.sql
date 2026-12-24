-- 菜单初始化依赖 MenuSeed.sql。保留已维护的名称、译文和权限。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
BEGIN TRAN;
IF OBJECT_ID('dbo.usp_LinkWinSeedMenu','P') IS NULL THROW 51110,'Install MenuSeed.sql first',1;
EXEC dbo.usp_LinkWinSeedMenu 'BASE',NULL,'dev',
    N'开发管理',N'Development',N'التطوير',
    'CodeOutlined',NULL,100,0;
EXEC dbo.usp_LinkWinSeedMenu 'BASE','dev','dev.components',
    N'组件展示',N'Component Gallery',N'معرض المكونات',
    'AppstoreOutlined','/dev/components',10,0;
EXEC dbo.usp_LinkWinSeedMenu 'BASE','dev','dev.guide',
    N'组件手册',N'Component Guide',N'دليل المكونات',
    'BookOutlined','/dev/component-guide',20,0;
COMMIT;
