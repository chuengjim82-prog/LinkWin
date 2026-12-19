-- Synthetic dependencies for the order schema and lookup queries.
CREATE TABLE dbo.tb_Base_Customer (Id bigint PRIMARY KEY, Code varchar(20), NameCn nvarchar(50), IsDeleted bit, IsActived bit);
CREATE TABLE dbo.tb_Base_Supplier (Id bigint PRIMARY KEY, Code varchar(20), NameCn nvarchar(50), IsDeleted bit, IsActived bit);
CREATE TABLE dbo.tb_Base_Consignee (Id bigint PRIMARY KEY, Code varchar(20), NameEn nvarchar(50), NameLc nvarchar(50),
    Address nvarchar(80), CustVatNo varchar(30), IsDeleted bit, IsActived bit);
CREATE TABLE dbo.vw_Base_SuppCustPort (Id bigint PRIMARY KEY, Code varchar(20), NameEn nvarchar(50), NameCn nvarchar(50), IsActived bit);
CREATE TABLE dbo.tb_Base_Serv1Kind (Id bigint PRIMARY KEY, Code varchar(20), NameCn nvarchar(50), IsDeleted bit, IsActived bit);
CREATE TABLE dbo.tb_Base_Serv2Type (Id bigint PRIMARY KEY, ServKindId bigint, Code varchar(20), NameCn nvarchar(50), IsDeleted bit, IsActived bit);
CREATE TABLE dbo.tb_Base_Serv3Name (Id bigint PRIMARY KEY, ServKindId bigint, Code varchar(20), NameCn nvarchar(50), IsDeleted bit, IsActived bit, IsSale bit);
CREATE TABLE dbo.tb_Base_Services (ServNameId bigint, ServItemId bigint, IsDeleted bit, IsActived bit, SortIndex int);
CREATE TABLE dbo.tb_Base_Serv4Item (Id bigint PRIMARY KEY, ServKindId bigint, Code varchar(20), IsDeleted bit, IsActived bit);
CREATE TABLE dbo.tb_Base_Serv4ItemAttn (Id bigint PRIMARY KEY, ServItemId bigint, FileNameCn nvarchar(50), NeAudit bit,
    DirtType int, IsDeleted bit, SortIndex int);
CREATE TABLE dbo.tb_Base_Serv4ItemCost (Id bigint PRIMARY KEY, ServItemId bigint, FeeItemId bigint, PayType int,
    IsNecessary bit, IsDeleted bit, SortIndex int);
CREATE TABLE dbo.tb_Finis_FeeUnit (Id bigint PRIMARY KEY, NameCN nvarchar(50), IsDeleted bit, IsActived bit);
CREATE TABLE dbo.tb_Finis_FeeItem (Id bigint PRIMARY KEY, NameCn nvarchar(50), FeeUnitId bigint, IsDeleted bit, IsActived bit, SortIndex int);
CREATE TABLE dbo.tb_FinsXs_BjInfo (Id bigint PRIMARY KEY);
CREATE TABLE dbo.tb_FinsXs_BjItem (Id bigint PRIMARY KEY);
CREATE TABLE dbo.tb_FinsCg_BjItem (Id bigint PRIMARY KEY);
CREATE TABLE dbo.tb_Base_CsReceiver (Id bigint PRIMARY KEY);

INSERT dbo.tb_Base_Customer VALUES (1,'CUSTOMER',N'测试客户',0,1);
INSERT dbo.tb_Base_Consignee VALUES (1,'CC','alpha','local',NULL,NULL,0,1),(2,'DD','deleted','other',NULL,NULL,1,1);
INSERT dbo.vw_Base_SuppCustPort VALUES (1,'PP','harbor',N'测试口岸',1);
INSERT dbo.tb_Base_Serv1Kind VALUES (1,'HY',N'海运',0,1);
INSERT dbo.tb_Base_Serv2Type VALUES (1,1,'JZX',N'集装箱',0,1);
INSERT dbo.tb_Base_Serv3Name VALUES (1,1,'TEST',N'测试产品',0,1,1);
INSERT dbo.tb_Base_Serv4Item VALUES (1,1,'HYCG',0,1);
INSERT dbo.tb_Base_Services VALUES (1,1,0,1,1);
ALTER TABLE dbo.tb_Logs_Login ADD CONSTRAINT CK_Test_Login CHECK (LoginType <> 'invalid');
