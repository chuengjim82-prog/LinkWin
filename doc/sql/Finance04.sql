SET XACT_ABORT ON;
IF DB_NAME()<>'LinkWinFmis' THROW 52200,N'请连接 LinkWinFmis',1;
BEGIN TRAN;
IF OBJECT_ID('dbo.tb_Fins_Bill','U') IS NULL
CREATE TABLE dbo.tb_Fins_Bill(
    Id int IDENTITY PRIMARY KEY,
    CompanyId int NOT NULL, Side char(2) NOT NULL CHECK(Side IN ('AR','AP')), OrderId int NOT NULL, PartyId int NOT NULL,
    PartyName nvarchar(250) NOT NULL, Currency varchar(3) NOT NULL, Amount decimal(20,2) NOT NULL, BusinessPaid decimal(20,2) NOT NULL,
    ConfirmationId int NOT NULL, ConfirmBillId int NOT NULL UNIQUE, PostingDate date NOT NULL, DueDate date NOT NULL,
    Statusi tinyint NOT NULL DEFAULT 1, ReversedAt datetime2(3), ReversedBy int, Reason nvarchar(500), RowVer rowversion,
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.tb_Fins_BillItem','U') IS NULL
CREATE TABLE dbo.tb_Fins_BillItem(
    Id int IDENTITY PRIMARY KEY,
    BillId int NOT NULL, LineIndex int NOT NULL, SourceKey nvarchar(150) NOT NULL, ServiceCostId int, FeeItemId int NOT NULL,
    Amount decimal(20,2) NOT NULL, BusinessPaid decimal(20,2) NOT NULL, Applied decimal(20,2) NOT NULL DEFAULT 0, Snapshot nvarchar(max) NOT NULL,
    UNIQUE(BillId,LineIndex), CHECK(ISJSON(Snapshot)=1), CHECK(Applied BETWEEN 0 AND ABS(Amount)),
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);

COMMIT;
GO
