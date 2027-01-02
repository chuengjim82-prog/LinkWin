-- SQL Server / LinkWinBzss. Append-only revisions, no changes to orders or quotes.
SET XACT_ABORT ON;
IF DB_NAME() <> 'LinkWinBzss' THROW 51000,'Expected LinkWinBzss',1;
BEGIN TRAN;
IF OBJECT_ID('dbo.tb_Finis_ChargeRule') IS NULL
CREATE TABLE dbo.tb_Finis_ChargeRule(
 Id int IDENTITY PRIMARY KEY, Side char(2) NOT NULL CHECK(Side IN ('AR','AP')),
 FeeItemXId int NOT NULL, Basis varchar(16) NOT NULL CHECK(Basis IN ('off','bill','box','weight','volume','days','pickup','delivery','return')),
 SupplierId int NULL, CreatorId int NOT NULL,CreatorNic nvarchar(100) NOT NULL,CreateTime datetime2 NOT NULL,
 INDEX IX_ChargeRule (Side,FeeItemXId,Id DESC)
);
IF OBJECT_ID('dbo.tb_Finis_QuoteReview') IS NULL
CREATE TABLE dbo.tb_Finis_QuoteReview(
 Id int IDENTITY PRIMARY KEY, Side char(2) NOT NULL CHECK(Side IN ('AR','AP')),
 BjInfoId int NOT NULL, VersionCode char(64) NOT NULL, IsActive bit NOT NULL,
 CreatorId int NOT NULL,CreatorNic nvarchar(100) NOT NULL,CreateTime datetime2 NOT NULL,
 INDEX IX_QuoteReview(Side,BjInfoId,Id DESC)
);
IF OBJECT_ID('dbo.tb_Finis_Confirmation') IS NULL
CREATE TABLE dbo.tb_Finis_Confirmation(
 Id int IDENTITY PRIMARY KEY, Side char(2) NOT NULL CHECK(Side IN ('AR','AP')),
 OrderId int NOT NULL, PreviousId int NULL, Statusi tinyint NOT NULL CHECK(Statusi BETWEEN 1 AND 4),
 Operation varchar(16) NOT NULL, Reason nvarchar(500) NOT NULL, InputJson nvarchar(max) NOT NULL CHECK(ISJSON(InputJson)=1),
 SnapshotJson nvarchar(max) NOT NULL CHECK(ISJSON(SnapshotJson)=1),
 CreatorId int NOT NULL,CreatorNic nvarchar(100) NOT NULL,CreateTime datetime2 NOT NULL,
 INDEX IX_Confirmation(Side,OrderId,Id DESC)
);
IF OBJECT_ID('dbo.tb_Finis_ConfirmBill') IS NULL
CREATE TABLE dbo.tb_Finis_ConfirmBill(
 Id int IDENTITY PRIMARY KEY, ConfirmationId int NOT NULL, PartyId int NOT NULL, Currency char(3) NOT NULL,
 Amount decimal(20,2) NOT NULL, Paid decimal(20,2) NOT NULL, LinesJson nvarchar(max) NOT NULL CHECK(ISJSON(LinesJson)=1),
 CreatorId int NOT NULL,CreatorNic nvarchar(100) NOT NULL,CreateTime datetime2 NOT NULL,
 UNIQUE(ConfirmationId,PartyId,Currency)
);
COMMIT;
