SET XACT_ABORT ON;
IF DB_NAME()<>'LinkWinFmis' THROW 52200,N'请连接 LinkWinFmis',1;
BEGIN TRAN;
IF OBJECT_ID('dbo.tb_Fins_Statement','U') IS NULL
CREATE TABLE dbo.tb_Fins_Statement(
    Id int IDENTITY PRIMARY KEY,
    CompanyId int NOT NULL, Side char(2) NOT NULL CHECK(Side IN ('AR','AP')), PartyId int NOT NULL, Currency varchar(3) NOT NULL,
    RequestId uniqueidentifier NOT NULL UNIQUE, BusinessDate date NOT NULL, Statusi tinyint NOT NULL DEFAULT 1,
    Evidence nvarchar(250) NOT NULL, ConfirmedBy int, ConfirmedAt datetime2(3), RowVer rowversion,
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.tb_Fins_StatementItem','U') IS NULL
CREATE TABLE dbo.tb_Fins_StatementItem(
    Id int IDENTITY PRIMARY KEY,
    StatementId int NOT NULL, BillItemId int NOT NULL, Amount decimal(20,2) NOT NULL CHECK(Amount>0), Confirmed decimal(20,2) NOT NULL DEFAULT 0,
    Disputed decimal(20,2) NOT NULL DEFAULT 0, Reason nvarchar(250), UNIQUE(StatementId,BillItemId),
    CHECK(Confirmed>=0 AND Disputed>=0 AND Confirmed+Disputed<=Amount),
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);

COMMIT;
GO
