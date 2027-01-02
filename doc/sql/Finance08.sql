SET XACT_ABORT ON;
IF DB_NAME()<>'LinkWinFmis' THROW 52200,N'请连接 LinkWinFmis',1;
BEGIN TRAN;
IF OBJECT_ID('dbo.tb_Bank_ImportBatch','U') IS NULL
CREATE TABLE dbo.tb_Bank_ImportBatch(
    Id int IDENTITY PRIMARY KEY,
    AccountFundId int NOT NULL, RequestId uniqueidentifier NOT NULL UNIQUE, FileName nvarchar(250) NOT NULL,
    FileHash varchar(64) NOT NULL, UNIQUE(AccountFundId,FileHash),
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.tb_Bank_Transaction','U') IS NULL
CREATE TABLE dbo.tb_Bank_Transaction(
    Id int IDENTITY PRIMARY KEY,
    BatchId int NOT NULL, AccountFundId int NOT NULL, ExternalId nvarchar(100), LineIndex int NOT NULL, BusinessDate date NOT NULL,
    PostingDate date NOT NULL, Amount decimal(20,2) NOT NULL CHECK(Amount<>0), Balance decimal(20,2) NULL, Evidence nvarchar(250) NOT NULL,
    OriginalRow nvarchar(max) NOT NULL, Applied decimal(20,2) NOT NULL DEFAULT 0, Review bit NOT NULL DEFAULT 0,
    CHECK(Applied BETWEEN 0 AND ABS(Amount)), UNIQUE(BatchId,LineIndex),
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.tb_Bank_Reconcile','U') IS NULL
CREATE TABLE dbo.tb_Bank_Reconcile(
    Id int IDENTITY PRIMARY KEY,
    AccountFundId int NOT NULL, RequestId uniqueidentifier NOT NULL UNIQUE, Evidence nvarchar(250) NOT NULL,
    ReversedBy int, ReversedAt datetime2(3),
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.tb_Bank_ReconcileItem','U') IS NULL
CREATE TABLE dbo.tb_Bank_ReconcileItem(
    Id int IDENTITY PRIMARY KEY,
    ReconcileId int NOT NULL, BankId int NOT NULL, JournalId int NOT NULL, Amount decimal(20,2) NOT NULL CHECK(Amount<>0), UNIQUE(ReconcileId,BankId,JournalId),
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID('dbo.tb_Bank_Transaction') AND name='UX_Bank_External')
    CREATE UNIQUE INDEX UX_Bank_External ON dbo.tb_Bank_Transaction(AccountFundId,ExternalId) WHERE ExternalId IS NOT NULL;
COMMIT;
GO
