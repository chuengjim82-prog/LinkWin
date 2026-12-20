-- Synthetic dependencies for the order schema and lookup queries.
CREATE TABLE dbo.tb_Base_Customer (Id int PRIMARY KEY, Code varchar(20), NameCn nvarchar(50), IsDeleted bit, IsActived bit, SaleManId int NULL, MercherId int NULL);
CREATE TABLE dbo.tb_Base_Supplier (Id int PRIMARY KEY, Code varchar(20), NameCn nvarchar(50), IsDeleted bit, IsActived bit);
CREATE TABLE dbo.tb_Base_Consignee (Id int PRIMARY KEY, Code varchar(20), NameEn nvarchar(50), NameLc nvarchar(50),
    Address nvarchar(80), CustVatNo varchar(30), IsDeleted bit, IsActived bit);
CREATE TABLE dbo.vw_Base_SuppCustPort (Id int PRIMARY KEY, Code varchar(20), NameEn nvarchar(50), NameCn nvarchar(50), IsActived bit);
CREATE TABLE dbo.tb_Base_Serv1Kind (Id int PRIMARY KEY, Code varchar(20), NameLtId int NOT NULL, IsDeleted bit, IsActived bit);
CREATE TABLE dbo.tb_Base_Serv2Type (Id int PRIMARY KEY, ServKindId int, Code varchar(20), NameLtId int NOT NULL, IsDeleted bit, IsActived bit);
CREATE TABLE dbo.tb_Base_Serv3Name (Id int PRIMARY KEY, ServKindId int, Code varchar(20), NameLtId int NOT NULL, IsDeleted bit, IsActived bit, IsSale bit);
CREATE TABLE dbo.tb_Base_Services (ServNameId int, ServItemId int, IsDeleted bit, IsActived bit, SortIndex int);
CREATE TABLE dbo.tb_Base_Serv4Item (Id int PRIMARY KEY, NameLtId int NOT NULL, ServKindId int, Code varchar(20), IsDeleted bit, IsActived bit);
CREATE TABLE dbo.tb_Base_Serv4ItemAttn (Id int PRIMARY KEY, ServItemId int, FileName varchar(100), NeAudit bit,
    DirtType int, IsDeleted bit, SortIndex int);
CREATE TABLE dbo.tb_Base_Serv4ItemCost (Id int PRIMARY KEY, ServItemId int, FeeItemId int, PayType int,
    IsNecessary bit, IsDeleted bit, SortIndex int);
CREATE TABLE dbo.tb_Finis_FeeUnit (Id int PRIMARY KEY, NameLtId int NOT NULL, IsDeleted bit, IsActived bit);
CREATE TABLE dbo.tb_Finis_FeeItem (Id int PRIMARY KEY, NameLtId int NOT NULL, FeeUnitId int, IsDeleted bit, IsActived bit, SortIndex int);
CREATE TABLE dbo.tb_Base_CsReceiver (Id int PRIMARY KEY);

INSERT dbo.tb_Base_Customer VALUES (1,'CUSTOMER',N'测试客户',0,1,NULL,NULL);
INSERT dbo.tb_Base_Consignee VALUES (1,'CC','alpha','local',NULL,NULL,0,1),(2,'DD','deleted','other',NULL,NULL,1,1);
INSERT dbo.vw_Base_SuppCustPort VALUES (1,'PP','harbor',N'测试口岸',1);
INSERT dbo.tb_Base_Serv1Kind VALUES (1,'HY',1,0,1);
INSERT dbo.tb_Base_Serv2Type VALUES (1,1,'JZX',1,0,1);
INSERT dbo.tb_Base_Serv3Name VALUES (1,1,'TEST',1,0,1,1);
INSERT dbo.tb_Base_Serv4Item VALUES (1,1,1,'HYCG',0,1);
INSERT dbo.tb_Base_Services VALUES (1,1,0,1,1);
ALTER TABLE dbo.tb_Logs_Login ADD CONSTRAINT CK_Test_Login CHECK (LoginType <> 'invalid');
CREATE TABLE dbo.tb_Order_DefStatus (Id int PRIMARY KEY, ServKindId int, ServTypeId int,
    StatusLevel tinyint, ObjectType int, Statusi int, Statuss varchar(50), NameLtId int,
    DisColor varchar(50), IsActived bit, IsVisibled bit, IsFinished bit, SortIndex tinyint, IsDeleted bit);
CREATE TABLE dbo.vw_Base_Serv4ItemStatus (ServItemId int, DefStatusId int, ServItemCode varchar(50),
    ServKindId int, IsDeleted bit, ServItemActived bit);
INSERT dbo.tb_Order_DefStatus VALUES (1,1,NULL,2,1,30,'Sea.Clearing',1,'cyan',1,1,0,40,0);
INSERT dbo.vw_Base_Serv4ItemStatus VALUES (1,1,'HYCG',1,0,1),(1,1,'REMOVED',1,1,1);
