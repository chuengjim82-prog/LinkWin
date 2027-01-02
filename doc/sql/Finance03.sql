SET XACT_ABORT ON;
IF DB_NAME()<>'LinkWinFmis' THROW 52200,N'请连接 LinkWinFmis',1;
BEGIN TRAN;
IF OBJECT_ID('dbo.tb_Fins_OrderCompany','U') IS NULL
CREATE TABLE dbo.tb_Fins_OrderCompany(
    Id int IDENTITY PRIMARY KEY,
    OrderId int NOT NULL UNIQUE, CompanyId int NOT NULL,
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.tb_Pays_Order','U') IS NULL
CREATE TABLE dbo.tb_Pays_Order(
    Id int IDENTITY PRIMARY KEY,
    CompanyId int NOT NULL, PartyId int NOT NULL, Currency varchar(3) NOT NULL, Amount decimal(20,2) NOT NULL CHECK(Amount>0),
    PaidAmount decimal(20,2) NOT NULL DEFAULT 0, AdvanceAmount decimal(20,2) NOT NULL DEFAULT 0, Statusi tinyint NOT NULL DEFAULT 1,
    PayType varchar(20) NOT NULL, RequestId uniqueidentifier NOT NULL UNIQUE, Remark nvarchar(250) NOT NULL,
    ApproverId int, ApprovedAt datetime2(3), AccountSnapshot nvarchar(1000), RowVer rowversion,
    CHECK(PaidAmount>=0 AND AdvanceAmount>=0 AND PaidAmount+AdvanceAmount<=Amount),
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.tb_Pays_OrderItem','U') IS NULL
CREATE TABLE dbo.tb_Pays_OrderItem(
    Id int IDENTITY PRIMARY KEY,
    PayOrderId int NOT NULL, OrderId int, ServiceCostId int, BillItemId int, AdvanceId int,
    Amount decimal(20,2) NOT NULL CHECK(Amount>0), PaidAmount decimal(20,2) NOT NULL DEFAULT 0, CHECK(PaidAmount BETWEEN 0 AND Amount),
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.tb_Pays_Record','U') IS NULL
CREATE TABLE dbo.tb_Pays_Record(
    Id int IDENTITY PRIMARY KEY,
    CompanyId int NOT NULL, PartyId int NOT NULL, AccountFundId int NOT NULL, Currency varchar(3) NOT NULL, Amount decimal(20,2) NOT NULL CHECK(Amount>0),
    RequestId uniqueidentifier NOT NULL UNIQUE, BusinessDate date NOT NULL, Evidence nvarchar(250) NOT NULL,
    FreezeId int NOT NULL, Applied decimal(20,2) NOT NULL DEFAULT 0, CHECK(Applied BETWEEN 0 AND Amount),
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.tb_Pays_RecordItem','U') IS NULL
CREATE TABLE dbo.tb_Pays_RecordItem(
    Id int IDENTITY PRIMARY KEY,
    RecordId int NOT NULL, OrderItemId int NOT NULL, Amount decimal(20,2) NOT NULL CHECK(Amount>0), UNIQUE(RecordId,OrderItemId),
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.tb_Pays_Advance','U') IS NULL
CREATE TABLE dbo.tb_Pays_Advance(
    Id int IDENTITY PRIMARY KEY,
    CompanyId int NOT NULL, EmployeePartyId int NOT NULL, Amount decimal(20,2) NOT NULL CHECK(Amount>0), Currency varchar(3) NOT NULL,
    RequestId uniqueidentifier NOT NULL UNIQUE, BusinessDate date NOT NULL, Evidence nvarchar(250) NOT NULL,
    ReimburseOrderId int, Applied decimal(20,2) NOT NULL DEFAULT 0, CHECK(Applied BETWEEN 0 AND Amount),
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.tb_Pays_AdvanceItem','U') IS NULL
CREATE TABLE dbo.tb_Pays_AdvanceItem(
    Id int IDENTITY PRIMARY KEY,
    AdvanceId int NOT NULL, OrderItemId int NOT NULL, Amount decimal(20,2) NOT NULL CHECK(Amount>0), UNIQUE(AdvanceId,OrderItemId),
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name='UX_Pays_ServiceCost' AND object_id=OBJECT_ID('dbo.tb_Pays_OrderItem'))
    CREATE UNIQUE INDEX UX_Pays_ServiceCost ON dbo.tb_Pays_OrderItem(ServiceCostId) WHERE ServiceCostId IS NOT NULL;
IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name='UX_Pays_Advance' AND object_id=OBJECT_ID('dbo.tb_Pays_OrderItem'))
    CREATE UNIQUE INDEX UX_Pays_Advance ON dbo.tb_Pays_OrderItem(AdvanceId) WHERE AdvanceId IS NOT NULL;
COMMIT;
GO
