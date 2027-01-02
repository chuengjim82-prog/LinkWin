-- 在 Finance04.sql 后执行。OrderId 逻辑关联业务订单，CompanyId 为空表示记录时尚未绑定。
IF DB_NAME()<>'LinkWinFmis' THROW 52400,N'请连接 LinkWinFmis',1;
IF OBJECT_ID('dbo.tb_Fins_FollowUp','U') IS NULL
CREATE TABLE dbo.tb_Fins_FollowUp(
    Id int IDENTITY PRIMARY KEY,
    OrderId int NOT NULL, OrderNo nvarchar(250) NOT NULL, CompanyId int NULL,
    Reason varchar(20) NOT NULL, Note nvarchar(500) NOT NULL,
    RequestId uniqueidentifier NOT NULL UNIQUE,
    CreatorId int NOT NULL, CreatorNic nvarchar(100) NOT NULL,
    CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    INDEX IX_Fins_FollowUp_Order (OrderId,CompanyId,Id DESC)
);
GO
CREATE OR ALTER VIEW dbo.vw_Fins_Exception AS
SELECT o.Id,o.OrderNo,m.CompanyId,
    CASE WHEN m.CompanyId IS NULL THEN 'Unbound' ELSE 'Review' END AS Status
FROM LinkWinBzss.dbo.tb_Order_BaseInfo o
LEFT JOIN dbo.tb_Fins_OrderCompany m ON m.OrderId=o.Id
WHERE o.IsDeleted=0 AND (m.CompanyId IS NULL OR EXISTS(
    SELECT 1 FROM dbo.tb_Fins_Bill b JOIN dbo.tb_Fins_BillItem i ON i.BillId=b.Id
    WHERE b.OrderId=o.Id AND b.CompanyId=m.CompanyId AND b.Statusi=1 AND i.BusinessPaid>i.Applied));
GO
