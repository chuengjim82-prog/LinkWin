SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBzss' THROW 51000,'Wrong database',1;
BEGIN TRANSACTION;
IF COL_LENGTH('dbo.tb_Order_Waybill','MasarCheckAt') IS NULL
BEGIN
    ALTER TABLE dbo.tb_Order_Waybill ADD MasarCheckAt datetime2(3), MasarNextAt datetime2(3),
        MasarCheckCount int NOT NULL DEFAULT 0, MasarFailCount int NOT NULL DEFAULT 0,
        MasarCheckMsg nvarchar(500), MasarSource tinyint NULL, MasarCandidateAt datetime2(3),
        MasarRequestId uniqueidentifier, MasarLease uniqueidentifier, MasarLeaseUntil datetime2(3),
        MasarCheckedNo nvarchar(255), MasarPaused bit NOT NULL DEFAULT 0;
    EXEC('CREATE INDEX IX_Masar_Due ON dbo.tb_Order_Waybill(MasarPaused,MasarNextAt,OrderId)
          INCLUDE(MasarLeaseUntil) WHERE IsDeleted=0 AND MasarSeenAt IS NULL');
END;
-- Only one environment may automatically write to this business database. Empty means disabled.
IF OBJECT_ID('dbo.tb_Order_MasarOwner') IS NULL
    CREATE TABLE dbo.tb_Order_MasarOwner(Id int PRIMARY KEY CHECK(Id=1),EnvCode varchar(32) NOT NULL);
IF OBJECT_ID('dbo.tb_Order_MasarOutbox') IS NULL
    CREATE TABLE dbo.tb_Order_MasarOutbox (Id int IDENTITY PRIMARY KEY, EnvCode varchar(32) NOT NULL, JobCode varchar(100), EventId uniqueidentifier NOT NULL UNIQUE, TraceId varchar(64) NOT NULL, ServiceName varchar(64) NOT NULL,
    CreateTime datetime2(3) NOT NULL, RunId uniqueidentifier, OrderId int NOT NULL, WaybillId int NOT NULL,
    WaybillNo nvarchar(255), TriggerType tinyint NOT NULL, UserId int NOT NULL, RequestId uniqueidentifier NOT NULL,
    DurationMs bigint NOT NULL, HttpStatus int, ResultCode varchar(40) NOT NULL, MasarSeenAt datetime2(3),
    ApplyResult varchar(40) NOT NULL, FailReason nvarchar(500));
IF OBJECT_ID('dbo.tb_Order_MasarNotice') IS NULL
BEGIN
    CREATE TABLE dbo.tb_Order_MasarNotice(Id int IDENTITY PRIMARY KEY, OrderId int NOT NULL, WaybillId int NOT NULL,
        WaybillNo nvarchar(255), UserId int NOT NULL, ResultCode varchar(40) NOT NULL, SeenAt datetime2(3),
        CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(), ReadAt datetime2(3));
    CREATE UNIQUE INDEX UX_Masar_Notice ON dbo.tb_Order_MasarNotice(OrderId,WaybillId,WaybillNo,ResultCode,SeenAt);
    CREATE INDEX IX_Masar_Unread ON dbo.tb_Order_MasarNotice(UserId,ReadAt);
END;
COMMIT;
