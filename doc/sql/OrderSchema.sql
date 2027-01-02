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
    [Id] int IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [Status1Id] int NULL,
    [Status1i] tinyint NOT NULL,
    [Status2Id] int NULL,
    [Status2i] tinyint NULL,
    [OrderNo] varchar(50) NOT NULL,
    [OrderDate] datetime NULL,
    [ServKindId] int NOT NULL,
    [ServTypeId] int NULL,
    [ServNameId] int NULL,
    [CustomerId] int NULL,
    [CustAgentId] int NULL,
    [DeclarationNo] varchar(50) NULL,
    [ClearanceTime] datetime NULL,
    [DeclareDocNo] varchar(50) NULL,
    [BookingNo] varchar(50) NULL,
    [TransAgentId] int NULL,
    [TransAgentDept] varchar(50) NULL,
    [XsBjInfoId] int NULL,
    [SaleManId] int NULL,
    [OperatorId] int NULL,
    [NeedDelivery] bit NULL,
    [ClosedAt] datetime2(3) NULL,
    [Remark] varchar(255) NULL,
    [RowVer] rowversion NULL,
    [IsDeleted] bit NULL,
    [CreatorId] int NULL,
    [CreatorNic] varchar(50) NULL,
    [CreateTime] datetime NULL,
    [UpdaterId] int NULL,
    [UpdaterNic] varchar(50) NULL,
    [UpdateTime] datetime NULL,
    [DeleterId] int NULL,
    [DeleterNic] varchar(50) NULL,
    [DeleteTime] datetime NULL
);

-- 订单商业发票
CREATE TABLE dbo.tb_Order_Invoice (
    [Id] int IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [OrderId] int NOT NULL,
    [InvoiceNo] nvarchar(64) NULL,
    [InvoiceDate] date NULL,
    [ExporterName] nvarchar(200) NULL,
    [Currency] char(3) NULL,
    [TtlAmount] decimal(19,4) NULL,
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
    [Id] int IDENTITY(1,1) NOT NULL CONSTRAINT PK_tb_Order_Waybill PRIMARY KEY CLUSTERED,
    [OrderId] int NOT NULL,
    [WaybillNo] nvarchar(64) NULL,
    [CarrierId] int NULL,
    [Vessel] nvarchar(200) NULL,
    [VoyageNo] nvarchar(64) NULL,
    [OriginPortName] varchar(100) NULL,
    [DestPortName] varchar(100) NULL,
    [CustomsPortId] int NULL,
    [CustomsId] int NULL,
    [BrokerAuthCode] varchar(50) NULL,
    [ETA] datetime2(3) NULL,
    [ArrivedAt] datetime2(3) NULL,
    [DischargedAt] datetime2(3) NULL,
    [SplitAt] datetime2(3) NULL,
    [ShipperName] nvarchar(200) NULL,
    [ConsigneeId] int NULL,
    [ConsigneeName] nvarchar(200) NULL,
    [Packages] int NULL,
    [GrossWeight] decimal(19,4) NULL,
    [Volume] decimal(19,4) NULL,
    [ClearanceMode] int NULL,
    [BrokerId] int NULL,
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
    DeleteTime datetime NULL
);
CREATE UNIQUE INDEX UX_tb_Order_Waybill_OrderId ON dbo.tb_Order_Waybill(OrderId) WHERE IsDeleted=0;
CREATE INDEX IX_tb_Order_Waybill_WaybillNo ON dbo.tb_Order_Waybill(WaybillNo);
CREATE INDEX IX_tb_Order_Waybill_ETA ON dbo.tb_Order_Waybill(ETA);

-- 海运货柜
CREATE TABLE dbo.tb_OdrHy_Container (
    [Id] int IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [OrderId] int NOT NULL,
    [ContainerNo] nvarchar(64) NULL,
    [SizeType] nvarchar(64) NULL,
    [SealNo] nvarchar(64) NULL,
    [Packages] int NULL,
    [GrossWeight] decimal(19,4) NULL,
    [Volume] decimal(19,4) NULL,
    [Status2Id] int NULL,
    [Status2i] int NOT NULL DEFAULT(0),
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
    [CsReceiverId] int NULL,
    [DeliveryAddress] nvarchar(500) NULL,
    [ReceiverName] nvarchar(200) NULL,
    [ReceiverPhone] nvarchar(64) NULL,
    [PickupSupplierId] int NULL,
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
    [DeliverySupplierId] int NULL,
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
    [ReturnSupplierId] int NULL,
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
CREATE UNIQUE INDEX UX_tb_OdrHy_Container_OrderId_ContainerNo ON dbo.tb_OdrHy_Container(OrderId,ContainerNo) WHERE IsDeleted=0 AND ContainerNo IS NOT NULL;
CREATE INDEX IX_tb_OdrHy_Container_Status2i_OrderId ON dbo.tb_OdrHy_Container(Status2i,OrderId);
CREATE INDEX IX_tb_OdrHy_Container_ContainerNo ON dbo.tb_OdrHy_Container(ContainerNo);

-- 海运商品
CREATE TABLE dbo.tb_OdrHy_GoodsInfo (
    [Id] int IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [OrderId] int NOT NULL,
    [InvoiceId] int NULL,
    [ContainerId] int NULL,
    [LineNo] int NULL,
    [GoodsName] nvarchar(500) NULL,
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
    DeleteTime datetime NULL
);
CREATE INDEX IX_tb_OdrHy_GoodsInfo_OrderId_LineNo ON dbo.tb_OdrHy_GoodsInfo(OrderId,[LineNo]);

-- 订单附件
CREATE TABLE dbo.tb_Order_ServiceAttn (
    [Id] int IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [OrderId] int NOT NULL,
    [ServItemAttnId] int NOT NULL,
    [ServAttnId] int NOT NULL,
    [ServStatusId] int NULL,
    [IsApplicable] bit NOT NULL DEFAULT 1,
    [AttnType] varchar(50) NOT NULL,
    [IsNeedful] bit NOT NULL,
    [NeAudit] bit NOT NULL,
    [NeExtract] bit NOT NULL,
    [IsExtract] bit NOT NULL,
    [IsAudit] bit NOT NULL,
    [IsQuoted] bit NOT NULL,
    [FormFileId] int NOT NULL,
    [FileNameO] varchar(255) NULL,
    [FileNameN] varchar(255) NULL,
    [IsUpload] bit NOT NULL,
    [UploadTime] datetime NULL,
    [AuditResult] int NULL,
    [AuditTime] datetime NULL,
    [AuditerId] int NULL,
    [AuditMemo] varchar(255) NULL,
    [Remark] varchar(255) NULL,
    [IsDeleted] bit NULL,
    [CreatorId] int NULL,
    [CreatorNic] varchar(50) NULL,
    [CreateTime] datetime NULL,
    [UpdaterId] int NULL,
    [UpdaterNic] varchar(50) NULL,
    [UpdateTime] datetime NULL,
    [DeleterId] int NULL,
    [DeleterNic] varchar(50) NULL,
    [DeleteTime] datetime NULL
);
CREATE INDEX IX_OrderServiceAttn_Stage ON dbo.tb_Order_ServiceAttn(OrderId,IsDeleted,IsApplicable,ServStatusId)
    INCLUDE(ServItemAttnId,ServAttnId);

-- 订单缴费，ObjType=1 时 ObjectId=OrderId，2 时为本单货柜 Id。保留逻辑关联。
CREATE TABLE dbo.tb_Order_ServiceCost (
    [Id] int IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [OrderId] int NOT NULL,
    [ObjType] tinyint NOT NULL,
    [ObjectId] int NOT NULL,
    [ServItemCostId] int NULL,
    [ServStatusId] int NOT NULL,
    [FeeItemId] int NOT NULL,
    [CostStatusi] tinyint NOT NULL,
    [PayFeeType] tinyint NOT NULL,
    [IsRequired] bit NOT NULL,
    [SuppType] varchar(50) NOT NULL,
    [SupplierId] int NOT NULL,
    [Currency] varchar(50) NOT NULL,
    [Amount] decimal(18,2) NOT NULL,
    [Remark] varchar(255) NULL,
    IsDeleted bit NOT NULL,
    CreatorId int NOT NULL,
    CreatorNic varchar(50) NOT NULL,
    CreateTime datetime NOT NULL,
    UpdaterId int NULL,
    UpdaterNic varchar(50) NULL,
    UpdateTime datetime NULL,
    DeleterId int NULL,
    DeleterNic varchar(50) NULL,
    DeleteTime datetime NULL
);
CREATE INDEX IX_tb_Order_ServiceCost_OrderId ON dbo.tb_Order_ServiceCost(OrderId);
CREATE INDEX IX_tb_Order_ServiceCost_FeeItemId ON dbo.tb_Order_ServiceCost(FeeItemId);
CREATE INDEX IX_tb_Order_ServiceCost_IsDeleted ON dbo.tb_Order_ServiceCost(IsDeleted);

-- 操作轨迹
CREATE TABLE dbo.tb_Order_TrackingInfo (
    [Id] int IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [OrderId] int NOT NULL,
    [ContainerId] int NULL,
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
    CHECK(BeforeJson IS NULL OR ISJSON(BeforeJson)=1),
    CHECK(AfterJson IS NULL OR ISJSON(AfterJson)=1)
);
CREATE INDEX IX_tb_Order_TrackingInfo_OrderId_ContainerId_OccurredAt ON dbo.tb_Order_TrackingInfo(OrderId,ContainerId,OccurredAt);
CREATE UNIQUE INDEX UX_tb_Order_TrackingInfo_OrderId_ContainerId_Source_RequestId_EventCode ON dbo.tb_Order_TrackingInfo(OrderId,ContainerId,Source,RequestId,EventCode) WHERE RequestId IS NOT NULL;
GO
:r doc/sql/OrderPaymentApply.sql
GO
:r doc/sql/vw_Order_BaseInfoHy.sql
GO
IF XACT_STATE() <> 1 THROW 51002, 'Transaction missing', 1;
COMMIT TRANSACTION;
