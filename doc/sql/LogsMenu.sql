-- 菜单初始化依赖 MenuSeed.sql。保留已维护的名称、译文和权限。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
BEGIN TRAN;
IF OBJECT_ID('dbo.usp_LinkWinSeedMenu','P') IS NULL THROW 51110,'Install MenuSeed.sql first',1;
EXEC dbo.usp_LinkWinSeedMenu 'BASE',NULL,'logs',
    N'系统日志',N'System Logs',N'سجلات النظام',
    'FileSearchOutlined',NULL,90,0;
EXEC dbo.usp_LinkWinSeedMenu 'BASE','logs','logs.login',
    N'登录日志',N'Sign-in Logs',N'سجلات الدخول',
    'LoginOutlined','/logs/login',10,0;
EXEC dbo.usp_LinkWinSeedMenu 'BASE','logs','logs.access',
    N'访问日志',N'Access Logs',N'سجلات الوصول',
    'GlobalOutlined','/logs/access',20,0;
EXEC dbo.usp_LinkWinSeedMenu 'BASE','logs','logs.operation',
    N'操作日志',N'Operation Logs',N'سجلات العمليات',
    'FormOutlined','/logs/operation',30,0;
EXEC dbo.usp_LinkWinSeedMenu 'BASE','logs','logs.exception',
    N'异常日志',N'Exception Logs',N'سجلات الاستثناءات',
    'WarningOutlined','/logs/exception',40,0;
EXEC dbo.usp_LinkWinSeedMenu 'BASE','logs','logs.data-change',
    N'数据变更',N'Data Changes',N'تغييرات البيانات',
    'HistoryOutlined','/logs/data-change',50,0;
COMMIT;
