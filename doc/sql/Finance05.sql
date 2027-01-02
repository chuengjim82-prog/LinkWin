SET XACT_ABORT ON;
IF DB_NAME()<>'LinkWinFmis' THROW 52200,N'请连接 LinkWinFmis',1;
BEGIN TRAN;
IF OBJECT_ID('dbo.tb_Recs_Order','U') IS NULL
CREATE TABLE dbo.tb_Recs_Order(
    Id int IDENTITY PRIMARY KEY,
    CompanyId int NOT NULL, PartyId int, Currency varchar(3) NOT NULL, Amount decimal(20,2) NOT NULL CHECK(Amount>0),
    Kind varchar(20) NOT NULL, RequestId uniqueidentifier NOT NULL UNIQUE, ClaimedBy int, ClaimedAt datetime2(3), RowVer rowversion,
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.tb_Recs_Record','U') IS NULL
CREATE TABLE dbo.tb_Recs_Record(
    Id int IDENTITY PRIMARY KEY,
    ReceivableOrderId int NOT NULL, AccountFundId int NOT NULL, Amount decimal(20,2) NOT NULL CHECK(Amount>0), Currency varchar(3) NOT NULL,
    RequestId uniqueidentifier NOT NULL UNIQUE, BusinessDate date NOT NULL, Evidence nvarchar(250) NOT NULL,
    Applied decimal(20,2) NOT NULL DEFAULT 0, CHECK(Applied BETWEEN 0 AND Amount),
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);

COMMIT;
GO
