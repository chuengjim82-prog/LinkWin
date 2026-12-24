-- 菜单初始化依赖 MenuSeed.sql。保留已维护的名称、译文和权限。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
BEGIN TRAN;
IF OBJECT_ID('dbo.usp_LinkWinSeedMenu','P') IS NULL THROW 51110,'Install MenuSeed.sql first',1;
EXEC dbo.usp_LinkWinSeedMenu 'BASE',NULL,'settings',
    N'系统设置',N'System Settings',N'إعدادات النظام',
    'SettingOutlined',NULL,50,0;
EXEC dbo.usp_LinkWinSeedMenu 'BASE','settings','settings.codex',
    N'单据编码',N'Document Numbering',N'ترقيم المستندات',
    'NumberOutlined','/basc/codex',10,0;
COMMIT;
