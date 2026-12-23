-- 日志概览只读取时间、应用和统计维度，避免扫描含请求正文等大字段的整行。
IF DB_NAME() <> N'LinkWinLogs' THROW 51000, 'Expected LinkWinLogs', 1;
SET XACT_ABORT ON;
SET LOCK_TIMEOUT 5000;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.tb_Logs_Access') AND name = N'IX_Logs_Access_Dashboard')
    CREATE INDEX IX_Logs_Access_Dashboard ON dbo.tb_Logs_Access(CreateTime DESC, Id DESC)
        INCLUDE (AppsCode);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.tb_Logs_Login') AND name = N'IX_Logs_Login_Dashboard')
    CREATE INDEX IX_Logs_Login_Dashboard ON dbo.tb_Logs_Login(CreateTime DESC, Id DESC)
        INCLUDE (AppsCode, LoginType);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.tb_Logs_Operation') AND name = N'IX_Logs_Operation_Dashboard')
    CREATE INDEX IX_Logs_Operation_Dashboard ON dbo.tb_Logs_Operation(CreateTime DESC, Id DESC)
        INCLUDE (AppsCode, ModuleName);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.tb_Logs_Exception') AND name = N'IX_Logs_Exception_Dashboard')
    CREATE INDEX IX_Logs_Exception_Dashboard ON dbo.tb_Logs_Exception(CreateTime DESC, Id DESC)
        INCLUDE (AppsCode, ExceptionType);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.tb_Logs_DataChange') AND name = N'IX_Logs_DataChange_Dashboard')
    CREATE INDEX IX_Logs_DataChange_Dashboard ON dbo.tb_Logs_DataChange(CreateTime DESC, Id DESC)
        INCLUDE (AppsCode, TableName, ChangeType);
SET LOCK_TIMEOUT -1;
