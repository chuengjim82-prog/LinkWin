-- LinkWinBzss / SQLCMD 模式，从项目根目录运行。一次性建库对象脚本，同名对象已存在时停止。
:ON ERROR EXIT
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET NUMERIC_ROUNDABORT OFF;
IF DB_NAME() <> N'LinkWinBzss' THROW 51000, 'Expected LinkWinBzss', 1;
IF EXISTS (SELECT 1 FROM sys.objects WHERE schema_id=SCHEMA_ID('dbo') AND name IN ('tb_Order_BaseInfo','tb_Order_Invoice','tb_Order_Waybill','tb_OdrHy_Container','tb_OdrHy_GoodsInfo','tb_Order_ServiceAttn','tb_Order_ServiceCost','tb_Order_TrackingInfo','vw_Order_BaseInfoHy')) THROW 51001, 'Target object already exists', 1;
BEGIN TRANSACTION;

-- 订单主表
CREATE TABLE dbo.tb_Order_BaseInfo (
    [Id] bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [OrderNo] nvarchar(64) NOT NULL,
    [OrderDate] datetime2(3) NOT NULL,
    [CustomerId] int NOT NULL REFERENCES dbo.tb_Base_Customer(Id),
    [CsRefNo] varchar(50) NULL,
    [ServKindId] int NOT NULL REFERENCES dbo.tb_Base_Serv1Kind(Id),
    [ServTypeId] int NULL REFERENCES dbo.tb_Base_Serv2Type(Id),
    [ServNameId] int NOT NULL REFERENCES dbo.tb_Base_Serv3Name(Id),
    [XsBjInfoId] int NULL REFERENCES dbo.tb_FinsXs_BjInfo(Id),
    [SalesId] int NULL,
    [OperatorId] int NULL,
    [Statusi] int NOT NULL DEFAULT(10),
    [Status1] int NOT NULL DEFAULT(0),
    [ClosedAt] datetime2(3) NULL,
    [Remark] nvarchar(500) NULL,
    [RowVer] rowversion,
    IsDeleted bit NOT NULL DEFAULT(0),
    CreatorId int NOT NULL,
    CreatorNic varchar(50) NOT NULL,
    CreateTime datetime NOT NULL DEFAULT(GETDATE()),
    UpdaterId int NULL,
    UpdaterNic varchar(50) NULL,
    UpdateTime datetime NULL,
    DeleterId int NULL,
    DeleterNic varchar(50) NULL,
    DeleteTime datetime NULL,
    UNIQUE(OrderNo)
);
CREATE INDEX IX_tb_Order_BaseInfo_ServKindId_Statusi_Status1_OrderDate_Id ON dbo.tb_Order_BaseInfo(ServKindId,Statusi,Status1,OrderDate,Id);
CREATE INDEX IX_tb_Order_BaseInfo_CustomerId_OrderDate ON dbo.tb_Order_BaseInfo(CustomerId,OrderDate);

-- 订单商业发票
CREATE TABLE dbo.tb_Order_Invoice (
    [Id] bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [OrderId] bigint NOT NULL REFERENCES dbo.tb_Order_BaseInfo(Id),
    [InvoiceNo] nvarchar(64) NULL,
    [InvoiceDate] date NULL,
    [Exporter] nvarchar(200) NULL,
    [BussType] nvarchar(64) NULL,
    [TransType] nvarchar(64) NULL,
    [DealDetails] nvarchar(500) NULL,
    [Currency] char(3) NULL,
    [TtlAmount] decimal(19,4) NULL,
    [IsPaymentVoucher] bit NULL,
    [Remark] nvarchar(500) NULL,
    IsDeleted bit NOT NULL DEFAULT(0),
    CreatorId int NOT NULL,
    CreatorNic varchar(50) NOT NULL,
    CreateTime datetime NOT NULL DEFAULT(GETDATE()),
    UpdaterId int NULL,
    UpdaterNic varchar(50) NULL,
    UpdateTime datetime NULL,
    DeleterId int NULL,
    DeleterNic varchar(50) NULL,
    DeleteTime datetime NULL,
    UNIQUE(OrderId),
    UNIQUE(OrderId,Id)
);

-- 提单及申报
CREATE TABLE dbo.tb_Order_Waybill (
    [OrderId] bigint NOT NULL REFERENCES dbo.tb_Order_BaseInfo(Id),
    [BookingNo] nvarchar(64) NULL,
    [WaybillNo] nvarchar(64) NULL,
    [CarrierId] int NULL,
    [Vessel] nvarchar(200) NULL,
    [VoyageNo] nvarchar(64) NULL,
    [OriginPortId] int NULL,
    [DestPortId] int NULL,
    [CustomsPortId] int NULL,
    [ETD] datetime2(3) NULL,
    [ETA] datetime2(3) NULL,
    [ArrivedAt] datetime2(3) NULL,
    [DischargedAt] datetime2(3) NULL,
    [ManifestConfirmedAt] datetime2(3) NULL,
    [SplitAt] datetime2(3) NULL,
    [ShipperName] nvarchar(200) NULL,
    [ShipperAddress] nvarchar(500) NULL,
    [ConsigneeId] int NULL REFERENCES dbo.tb_Base_Consignee(Id),
    [ConsigneeName] nvarchar(200) NULL,
    [ConsigneeAddress] nvarchar(500) NULL,
    [VatNo] nvarchar(64) NULL,
    [Packages] int NULL,
    [GrossWeight] decimal(19,4) NULL,
    [Volume] decimal(19,4) NULL,
    [ClearanceMode] int NULL,
    [BrokerId] int NULL REFERENCES dbo.tb_Base_Supplier(Id),
    [MasarSeenAt] datetime2(3) NULL,
    [DeadlineAt] datetime2(3) NULL,
    [DeclarationNo] nvarchar(64) NULL,
    [ExternalRefNo] nvarchar(64) NULL,
    [SubmittedAt] datetime2(3) NULL,
    [AcceptedAt] datetime2(3) NULL,
    [FailureReason] nvarchar(500) NULL,
    [Remark] nvarchar(500) NULL,
    IsDeleted bit NOT NULL DEFAULT(0),
    CreatorId int NOT NULL,
    CreatorNic varchar(50) NOT NULL,
    CreateTime datetime NOT NULL DEFAULT(GETDATE()),
    UpdaterId int NULL,
    UpdaterNic varchar(50) NULL,
    UpdateTime datetime NULL,
    DeleterId int NULL,
    DeleterNic varchar(50) NULL,
    DeleteTime datetime NULL,
    PRIMARY KEY(OrderId)
);
CREATE INDEX IX_tb_Order_Waybill_WaybillNo ON dbo.tb_Order_Waybill(WaybillNo);
CREATE INDEX IX_tb_Order_Waybill_ETA ON dbo.tb_Order_Waybill(ETA);

-- 海运货柜
CREATE TABLE dbo.tb_OdrHy_Container (
    [Id] bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [OrderId] bigint NOT NULL REFERENCES dbo.tb_Order_BaseInfo(Id),
    [ContainerNo] nvarchar(64) NOT NULL,
    [SizeType] nvarchar(64) NULL,
    [SealNo] nvarchar(64) NULL,
    [Packages] int NULL,
    [GrossWeight] decimal(19,4) NULL,
    [Volume] decimal(19,4) NULL,
    [Statusi] int NOT NULL DEFAULT(0),
    [ClosedAt] datetime2(3) NULL,
    [CloseReason] nvarchar(200) NULL,
    [Remark] nvarchar(500) NULL,
    [NeedInspection] bit NULL,
    [InspectionNo] nvarchar(64) NULL,
    [InspectionTime] datetime2(3) NULL,
    [InspectionResult] int NULL,
    [InspectionRemark] nvarchar(500) NULL,
    [HoldTime] datetime2(3) NULL,
    [HoldReason] nvarchar(500) NULL,
    [GuaranteeNo] nvarchar(64) NULL,
    [ResolvedTime] datetime2(3) NULL,
    [Resolution] nvarchar(500) NULL,
    [ReturnedPortTime] datetime2(3) NULL,
    [ReleasedAt] datetime2(3) NULL,
    [InstructedAt] datetime2(3) NULL,
    [PickupMode] int NULL,
    [CsReceiverId] int NULL REFERENCES dbo.tb_Base_CsReceiver(Id),
    [DeliveryAddress] nvarchar(500) NULL,
    [ReceiverName] nvarchar(200) NULL,
    [ReceiverPhone] nvarchar(64) NULL,
    [PickupSupplierId] int NULL REFERENCES dbo.tb_Base_Supplier(Id),
    [PickupBookingNo] nvarchar(64) NULL,
    [PickupAppointmentAt] datetime2(3) NULL,
    [PickupPlate] nvarchar(64) NULL,
    [PickupDriver] nvarchar(200) NULL,
    [PickupPhone] nvarchar(64) NULL,
    [PickedUpAt] datetime2(3) NULL,
    [YardId] int NULL,
    [StorageInTime] datetime2(3) NULL,
    [StorageOutTime] datetime2(3) NULL,
    [StorageRemark] nvarchar(500) NULL,
    [DeliverySupplierId] int NULL REFERENCES dbo.tb_Base_Supplier(Id),
    [DeliveryBookingNo] nvarchar(64) NULL,
    [DeliveryAppointmentAt] datetime2(3) NULL,
    [DeliveryPlate] nvarchar(64) NULL,
    [DeliveryDriver] nvarchar(200) NULL,
    [DeliveryPhone] nvarchar(64) NULL,
    [DeliveryStartTime] datetime2(3) NULL,
    [DeliveryArrivedAt] datetime2(3) NULL,
    [SignedTime] datetime2(3) NULL,
    [SignedBy] nvarchar(200) NULL,
    [SignedRemark] nvarchar(500) NULL,
    [SignedUserId] int NULL,
    [SignedUserNic] nvarchar(200) NULL,
    [NeedReturn] bit NULL,
    [LastReturnDay] date NULL,
    [ReturnYardId] int NULL,
    [ReturnedTime] datetime2(3) NULL,
    [ReturnedRemark] nvarchar(500) NULL,
    [ReturnSupplierId] int NULL REFERENCES dbo.tb_Base_Supplier(Id),
    [ReturnBookingNo] nvarchar(64) NULL,
    [ReturnAppointmentAt] datetime2(3) NULL,
    [ReturnPlate] nvarchar(64) NULL,
    [ReturnDriver] nvarchar(200) NULL,
    [ReturnPhone] nvarchar(64) NULL,
    [RowVer] rowversion,
    IsDeleted bit NOT NULL DEFAULT(0),
    CreatorId int NOT NULL,
    CreatorNic varchar(50) NOT NULL,
    CreateTime datetime NOT NULL DEFAULT(GETDATE()),
    UpdaterId int NULL,
    UpdaterNic varchar(50) NULL,
    UpdateTime datetime NULL,
    DeleterId int NULL,
    DeleterNic varchar(50) NULL,
    DeleteTime datetime NULL,
    UNIQUE(OrderId,Id),
    CHECK(LEN(ContainerNo)>0),
    CHECK(StorageOutTime IS NULL OR (StorageInTime IS NOT NULL AND StorageOutTime>=StorageInTime))
);
CREATE UNIQUE INDEX UX_tb_OdrHy_Container_OrderId_ContainerNo ON dbo.tb_OdrHy_Container(OrderId,ContainerNo) WHERE IsDeleted=0;
CREATE INDEX IX_tb_OdrHy_Container_Statusi_OrderId ON dbo.tb_OdrHy_Container(Statusi,OrderId);
CREATE INDEX IX_tb_OdrHy_Container_ContainerNo ON dbo.tb_OdrHy_Container(ContainerNo);

-- 海运商品
CREATE TABLE dbo.tb_OdrHy_GoodsInfo (
    [Id] bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [OrderId] bigint NOT NULL REFERENCES dbo.tb_Order_BaseInfo(Id),
    [InvoiceId] bigint NULL,
    [ContainerId] bigint NULL,
    [LineNo] int NULL,
    [GoodsName] nvarchar(500) NOT NULL,
    [GoodsSpec] nvarchar(500) NULL,
    [HsCode] nvarchar(64) NULL,
    [OriginCountryId] int NULL,
    [CountryName] nvarchar(200) NULL,
    [SaberNo] nvarchar(64) NULL,
    [Unit] nvarchar(64) NULL,
    [Quantity] decimal(19,4) NULL,
    [Price] decimal(19,6) NULL,
    [Amount] decimal(19,4) NULL,
    [Currency] char(3) NULL,
    [NWeight] decimal(19,4) NULL,
    [GWeight] decimal(19,4) NULL,
    [Measurement] decimal(19,4) NULL,
    [Remark] nvarchar(500) NULL,
    IsDeleted bit NOT NULL DEFAULT(0),
    CreatorId int NOT NULL,
    CreatorNic varchar(50) NOT NULL,
    CreateTime datetime NOT NULL DEFAULT(GETDATE()),
    UpdaterId int NULL,
    UpdaterNic varchar(50) NULL,
    UpdateTime datetime NULL,
    DeleterId int NULL,
    DeleterNic varchar(50) NULL,
    DeleteTime datetime NULL,
    FOREIGN KEY(OrderId,ContainerId) REFERENCES dbo.tb_OdrHy_Container(OrderId,Id),
    FOREIGN KEY(OrderId,InvoiceId) REFERENCES dbo.tb_Order_Invoice(OrderId,Id)
);
CREATE INDEX IX_tb_OdrHy_GoodsInfo_OrderId_LineNo ON dbo.tb_OdrHy_GoodsInfo(OrderId,[LineNo]);

-- 订单附件
CREATE TABLE dbo.tb_Order_ServiceAttn (
    [Id] bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [OrderId] bigint NOT NULL REFERENCES dbo.tb_Order_BaseInfo(Id),
    [ContainerId] bigint NULL,
    [InvoiceId] bigint NULL,
    [ServItemAttnId] int NULL REFERENCES dbo.tb_Base_Serv4ItemAttn(Id),
    [DocType] nvarchar(64) NOT NULL,
    [OssFileId] bigint NULL,
    [IsRequired] bit NOT NULL DEFAULT(0),
    [NeAudit] bit NOT NULL DEFAULT(0),
    [AuditResult] int NULL,
    [AuditorId] int NULL,
    [AuditTime] datetime2(3) NULL,
    [AuditMemo] nvarchar(500) NULL,
    [VersionNo] int NOT NULL DEFAULT(1),
    [Remark] nvarchar(500) NULL,
    IsDeleted bit NOT NULL DEFAULT(0),
    CreatorId int NOT NULL,
    CreatorNic varchar(50) NOT NULL,
    CreateTime datetime NOT NULL DEFAULT(GETDATE()),
    UpdaterId int NULL,
    UpdaterNic varchar(50) NULL,
    UpdateTime datetime NULL,
    DeleterId int NULL,
    DeleterNic varchar(50) NULL,
    DeleteTime datetime NULL,
    FOREIGN KEY(OrderId,ContainerId) REFERENCES dbo.tb_OdrHy_Container(OrderId,Id),
    FOREIGN KEY(OrderId,InvoiceId) REFERENCES dbo.tb_Order_Invoice(OrderId,Id)
);
CREATE INDEX IX_tb_Order_ServiceAttn_OrderId_ContainerId_DocType ON dbo.tb_Order_ServiceAttn(OrderId,ContainerId,DocType);

-- 订单费用
CREATE TABLE dbo.tb_Order_ServiceCost (
    [Id] bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [OrderId] bigint NOT NULL REFERENCES dbo.tb_Order_BaseInfo(Id),
    [ContainerId] bigint NULL,
    [ServItemCostId] int NULL REFERENCES dbo.tb_Base_Serv4ItemCost(Id),
    [Direction] int NOT NULL,
    [FeeItemId] int NOT NULL REFERENCES dbo.tb_Finis_FeeItem(Id),
    [CustomerId] int NULL REFERENCES dbo.tb_Base_Customer(Id),
    [SupplierId] int NULL REFERENCES dbo.tb_Base_Supplier(Id),
    [XsBjItemId] int NULL REFERENCES dbo.tb_FinsXs_BjItem(Id),
    [CgBjItemId] int NULL REFERENCES dbo.tb_FinsCg_BjItem(Id),
    [Quantity] decimal(19,4) NULL,
    [Unit] nvarchar(64) NULL,
    [UnitPrice] decimal(19,6) NULL,
    [Currency] char(3) NULL,
    [TaxRate] decimal(19,4) NULL,
    [Amount] decimal(19,4) NULL,
    [Statusi] int NOT NULL DEFAULT(0),
    [Remark] nvarchar(500) NULL,
    IsDeleted bit NOT NULL DEFAULT(0),
    CreatorId int NOT NULL,
    CreatorNic varchar(50) NOT NULL,
    CreateTime datetime NOT NULL DEFAULT(GETDATE()),
    UpdaterId int NULL,
    UpdaterNic varchar(50) NULL,
    UpdateTime datetime NULL,
    DeleterId int NULL,
    DeleterNic varchar(50) NULL,
    DeleteTime datetime NULL,
    FOREIGN KEY(OrderId,ContainerId) REFERENCES dbo.tb_OdrHy_Container(OrderId,Id)
);
CREATE INDEX IX_tb_Order_ServiceCost_OrderId_Direction_Currency ON dbo.tb_Order_ServiceCost(OrderId,Direction,Currency);

-- 操作轨迹
CREATE TABLE dbo.tb_Order_TrackingInfo (
    [Id] bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [OrderId] bigint NOT NULL REFERENCES dbo.tb_Order_BaseInfo(Id),
    [ContainerId] bigint NULL,
    [EventCode] nvarchar(64) NOT NULL,
    [LegType] int NULL,
    [FromStatus] int NULL,
    [ToStatus] int NULL,
    [OccurredAt] datetime2(3) NOT NULL,
    [OperatorId] int NULL,
    [Source] nvarchar(64) NULL,
    [RequestId] nvarchar(64) NULL,
    [BeforeJson] nvarchar(max) NULL,
    [AfterJson] nvarchar(max) NULL,
    [Remark] nvarchar(500) NULL,
    IsDeleted bit NOT NULL DEFAULT(0),
    CreatorId int NOT NULL,
    CreatorNic varchar(50) NOT NULL,
    CreateTime datetime NOT NULL DEFAULT(GETDATE()),
    UpdaterId int NULL,
    UpdaterNic varchar(50) NULL,
    UpdateTime datetime NULL,
    DeleterId int NULL,
    DeleterNic varchar(50) NULL,
    DeleteTime datetime NULL,
    FOREIGN KEY(OrderId,ContainerId) REFERENCES dbo.tb_OdrHy_Container(OrderId,Id),
    CHECK(BeforeJson IS NULL OR ISJSON(BeforeJson)=1),
    CHECK(AfterJson IS NULL OR ISJSON(AfterJson)=1)
);
CREATE INDEX IX_tb_Order_TrackingInfo_OrderId_ContainerId_OccurredAt ON dbo.tb_Order_TrackingInfo(OrderId,ContainerId,OccurredAt);
CREATE UNIQUE INDEX UX_tb_Order_TrackingInfo_OrderId_ContainerId_Source_RequestId_EventCode ON dbo.tb_Order_TrackingInfo(OrderId,ContainerId,Source,RequestId,EventCode) WHERE RequestId IS NOT NULL;
GO
:r doc/sql/vw_Order_BaseInfoHy.sql
GO
IF XACT_STATE() <> 1 THROW 51002, 'Transaction missing', 1;
COMMIT TRANSACTION;
