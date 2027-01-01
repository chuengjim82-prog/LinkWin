SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinLogs' THROW 51000,'Wrong database',1;
BEGIN TRANSACTION;
IF OBJECT_ID('dbo.tb_Logs_JobRun') IS NULL
BEGIN
    CREATE TABLE dbo.tb_Logs_JobRun (Id int IDENTITY PRIMARY KEY, EnvCode varchar(32) NOT NULL, JobCode varchar(100) NOT NULL, RunId uniqueidentifier NOT NULL UNIQUE, WorkerId varchar(128) NOT NULL,
    StartedAt datetime2(3) NOT NULL, FinishedAt datetime2(3) NOT NULL, Resulti tinyint NOT NULL,
    Processed int NOT NULL, Succeeded int NOT NULL, Failed int NOT NULL, Message nvarchar(500),
        EventId uniqueidentifier NOT NULL UNIQUE, TraceId varchar(64) NOT NULL, ServiceName varchar(64) NOT NULL,
        CreateTime datetime2(3) NOT NULL);
    CREATE INDEX IX_JobRun_Time ON dbo.tb_Logs_JobRun(EnvCode,JobCode,StartedAt DESC);
END;
IF OBJECT_ID('dbo.tb_Logs_OrderMasar') IS NULL
BEGIN
    CREATE TABLE dbo.tb_Logs_OrderMasar (Id int IDENTITY PRIMARY KEY, EnvCode varchar(32) NOT NULL, JobCode varchar(100), EventId uniqueidentifier NOT NULL UNIQUE, TraceId varchar(64) NOT NULL, ServiceName varchar(64) NOT NULL,
    CreateTime datetime2(3) NOT NULL, RunId uniqueidentifier, OrderId int NOT NULL, WaybillId int NOT NULL,
    WaybillNo nvarchar(255), TriggerType tinyint NOT NULL, UserId int NOT NULL, RequestId uniqueidentifier NOT NULL,
    DurationMs bigint NOT NULL, HttpStatus int, ResultCode varchar(40) NOT NULL, MasarSeenAt datetime2(3),
    ApplyResult varchar(40) NOT NULL, FailReason nvarchar(500));
    CREATE INDEX IX_Masar_Order ON dbo.tb_Logs_OrderMasar(OrderId,CreateTime DESC);
    CREATE INDEX IX_Masar_Run ON dbo.tb_Logs_OrderMasar(RunId,CreateTime);
END;
COMMIT;
