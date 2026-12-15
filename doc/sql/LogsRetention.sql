IF DB_NAME() <> N'LinkWinLogs' THROW 51000, 'Expected LinkWinLogs', 1;
-- 先核对保留期限，手工执行时将 @Execute 改为 1。每次每表最多删除 5000 行。
DECLARE @Execute bit=0;
IF @Execute=1 DELETE TOP (5000) FROM dbo.tb_Logs_Login WHERE CreateTime<DATEADD(day,-180,SYSUTCDATETIME());
IF @Execute=1 DELETE TOP (5000) FROM dbo.tb_Logs_Access WHERE CreateTime<DATEADD(day,-90,SYSUTCDATETIME());
IF @Execute=1 DELETE TOP (5000) FROM dbo.tb_Logs_Operation WHERE CreateTime<DATEADD(day,-365,SYSUTCDATETIME());
IF @Execute=1 DELETE TOP (5000) FROM dbo.tb_Logs_Exception WHERE CreateTime<DATEADD(day,-180,SYSUTCDATETIME());
IF @Execute=1 DELETE TOP (5000) FROM dbo.tb_Logs_DataChange WHERE CreateTime<DATEADD(day,-365,SYSUTCDATETIME());
