SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBase' THROW 51000,'Wrong database',1;
BEGIN TRANSACTION;
IF OBJECT_ID('dbo.tb_Jobs_BgService') IS NULL
BEGIN
    CREATE TABLE dbo.tb_Jobs_BgService (
    Id int IDENTITY PRIMARY KEY, EnvCode varchar(32) NOT NULL, JobCode varchar(100) NOT NULL, JobName nvarchar(100) NOT NULL,
    IsActived bit NOT NULL DEFAULT 0, IntervalSeconds int NOT NULL DEFAULT 60 CHECK(IntervalSeconds BETWEEN 1 AND 86400),
    BatchSize int NOT NULL DEFAULT 20 CHECK(BatchSize BETWEEN 1 AND 1000),
    TimeoutSeconds int NOT NULL DEFAULT 300 CHECK(TimeoutSeconds BETWEEN 5 AND 86400),
    NextRunAt datetime2(3), IsRunning bit NOT NULL DEFAULT 0, RunId uniqueidentifier, WorkerId varchar(128),
    StartedAt datetime2(3), HeartbeatAt datetime2(3), LeaseUntil datetime2(3),
    LastStartedAt datetime2(3), LastFinishedAt datetime2(3), LastResulti tinyint NOT NULL DEFAULT 0,
    LastMessage nvarchar(500), FailCount int NOT NULL DEFAULT 0, SortIndex int NOT NULL DEFAULT 0, Remark nvarchar(500),
    CreatorId int NOT NULL DEFAULT 0, CreatorNic nvarchar(100) NOT NULL DEFAULT 'Jobs', CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdaterId int, UpdaterNic nvarchar(100), UpdateTime datetime2(3), IsDeleted bit NOT NULL DEFAULT 0,
    DeleterId int, DeleterNic nvarchar(100), DeleteTime datetime2(3), RowVer rowversion);
    CREATE UNIQUE INDEX UX_Jobs_Code ON dbo.tb_Jobs_BgService(EnvCode,JobCode) WHERE IsDeleted=0;
    CREATE INDEX IX_Jobs_Due ON dbo.tb_Jobs_BgService(EnvCode,IsActived,NextRunAt) WHERE IsDeleted=0;
END;
IF OBJECT_ID('dbo.tb_Jobs_RunOutbox') IS NULL
    CREATE TABLE dbo.tb_Jobs_RunOutbox (Id int IDENTITY PRIMARY KEY, EnvCode varchar(32) NOT NULL, JobCode varchar(100) NOT NULL, RunId uniqueidentifier NOT NULL UNIQUE, WorkerId varchar(128) NOT NULL,
    StartedAt datetime2(3) NOT NULL, FinishedAt datetime2(3) NOT NULL, Resulti tinyint NOT NULL,
    Processed int NOT NULL, Succeeded int NOT NULL, Failed int NOT NULL, Message nvarchar(500));
COMMIT;
