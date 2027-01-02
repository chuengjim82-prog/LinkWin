-- 已有库单独执行。新库由 OrderSchema.sql 引入。所有时间使用 UTC。
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBzss' THROW 51001, N'请在 LinkWinBzss 执行', 1;
IF OBJECT_ID(N'dbo.tb_Order_ServiceCost',N'U') IS NULL THROW 51002,N'缺少订单费用表',1;
IF OBJECT_ID(N'dbo.tb_Order_PaymentApply', N'U') IS NULL
BEGIN
    BEGIN TRANSACTION;
    CREATE TABLE dbo.tb_Order_PaymentApply (
        Id int IDENTITY(1,1) NOT NULL PRIMARY KEY,
        ApplyNo AS ('PA'+CONVERT(varchar(10),Id)) PERSISTED,
        OrderId int NOT NULL, -- tb_Order_BaseInfo.Id
        ServiceCostId int NOT NULL, -- tb_Order_ServiceCost.Id，同一费用退回后可以重新申请
        FeeItemId int NOT NULL, -- tb_Finis_FeeItem.Id
        PayFeeType tinyint NOT NULL CHECK (PayFeeType IN (1,3)),
        SupplierId int NOT NULL, -- tb_Base_Supplier.Id
        Amount decimal(18,2) NOT NULL CHECK (Amount>0),
        Currency varchar(3) NOT NULL,
        PayMethod varchar(20) NOT NULL CHECK (PayMethod IN ('SADAD-ESAL','SADAD-ONETIME','Cash','Transfer')),
        SadadNo varchar(64) NULL,
        InvoiceFileId int NULL, -- LinkWinFile 文件编号，空表示未附付款发票
        InvoiceFileName nvarchar(512) NULL,
        Remark nvarchar(255) NULL,
        Statusi tinyint NOT NULL CHECK (Statusi BETWEEN 1 AND 4), -- 1 待审核 2 付款中 3 已付款 4 已退回
        ApplyUserId int NOT NULL,
        ApplyTime datetime2(3) NOT NULL,
        AuditUserId int NULL,
        AuditTime datetime2(3) NULL,
        AuditRemark nvarchar(500) NULL,
        IsDeleted bit NOT NULL DEFAULT 0,
        CreatorId int NOT NULL, CreatorNic varchar(50) NOT NULL, CreateTime datetime NOT NULL,
        UpdaterId int NULL, UpdaterNic varchar(50) NULL, UpdateTime datetime NULL,
        DeleterId int NULL, DeleterNic varchar(50) NULL, DeleteTime datetime NULL,
        CHECK ((PayMethod IN ('Cash','Transfer') AND SadadNo IS NULL) OR
               (PayMethod IN ('SADAD-ESAL','SADAD-ONETIME') AND SadadNo IS NOT NULL AND LEN(SadadNo)>0))
    );
    CREATE UNIQUE INDEX UX_PaymentApply_Active ON dbo.tb_Order_PaymentApply(ServiceCostId) WHERE IsDeleted=0 AND Statusi<4;
    CREATE INDEX IX_PaymentApply_OrderCost ON dbo.tb_Order_PaymentApply(OrderId,ServiceCostId,Id DESC);
    COMMIT;
END;
