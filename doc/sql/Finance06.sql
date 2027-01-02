SET XACT_ABORT ON;
IF DB_NAME()<>'LinkWinFmis' THROW 52200,N'请连接 LinkWinFmis',1;
BEGIN TRAN;
IF OBJECT_ID('dbo.tb_Fins_WriteOff','U') IS NULL
CREATE TABLE dbo.tb_Fins_WriteOff(
    Id int IDENTITY PRIMARY KEY,
    CompanyId int NOT NULL, WriteOffType tinyint NOT NULL CHECK(WriteOffType IN (1,2,3)), RequestId uniqueidentifier NOT NULL UNIQUE,
    BusinessDate date NOT NULL, Evidence nvarchar(250) NOT NULL, ReversedAt datetime2(3), ReversedBy int, ReverseReason nvarchar(250),
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.tb_Fins_WriteOffItem','U') IS NULL
CREATE TABLE dbo.tb_Fins_WriteOffItem(
    Id int IDENTITY PRIMARY KEY,
    WriteOffId int NOT NULL, BillItemId int NOT NULL, SourceType varchar(20) NOT NULL, SourceId int NOT NULL,
    BillCurrency varchar(3) NOT NULL, BillAmount decimal(20,2) NOT NULL CHECK(BillAmount>0), FundCurrency varchar(3) NOT NULL,
    FundAmount decimal(20,2) NOT NULL CHECK(FundAmount>0), Rate decimal(28,10) NOT NULL CHECK(Rate>0),
    UNIQUE(WriteOffId,BillItemId,SourceType,SourceId),
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);

COMMIT;
GO
