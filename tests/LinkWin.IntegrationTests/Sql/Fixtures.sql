-- Synthetic dependencies for the order schema and lookup queries.
CREATE TABLE dbo.tb_Base_Customer (Id int PRIMARY KEY, Code varchar(20), NameCn nvarchar(50), IsDeleted bit, IsActived bit, SaleManId int NULL, MercherId int NULL);
CREATE TABLE dbo.tb_Base_Supplier (Id int PRIMARY KEY, Code varchar(20), NameCn nvarchar(50), NameEn varchar(50),
    NameLc nvarchar(50), SuppType varchar(50), IsDeleted bit, IsActived bit);
INSERT dbo.tb_Base_Supplier (Id, Code, NameCn, SuppType, IsDeleted, IsActived) VALUES
    (9,'AG',N'测试代理','CustAgent',0,1), (12,'S1',N'测试船公司','Shipping',0,1),
    (13,'S2',N'停用船公司','Shipping',0,0), (14,'S3',N'已删除船公司','Shipping',1,1);
GO
CREATE VIEW dbo.vw_Base_SuppShipping AS
SELECT Id, Code, NameCn, NameEn, NameLc FROM dbo.tb_Base_Supplier
WHERE SuppType='Shipping' AND IsDeleted=0 AND IsActived=1;
GO
CREATE TABLE dbo.tb_Base_Consignee (Id int PRIMARY KEY, Code varchar(20), NameEn nvarchar(50), NameLc nvarchar(50),
    Address nvarchar(80), CustVatNo varchar(30), IsDeleted bit, IsActived bit);
CREATE TABLE dbo.vw_Base_SuppCustAgent (Id int PRIMARY KEY, Code varchar(50), NameCn nvarchar(50), NameEn varchar(50), NameLc nvarchar(50));
INSERT dbo.vw_Base_SuppCustAgent VALUES (9,'AG',N'测试代理','agent',NULL);
CREATE TABLE dbo.vw_Base_SuppCustPort (Id int PRIMARY KEY, Code varchar(20), NameEn nvarchar(50), NameCn nvarchar(50), IsActived bit);
CREATE TABLE dbo.tb_Base_Serv1Kind (Id int PRIMARY KEY, Code varchar(20), NameLtId int NOT NULL, IsDeleted bit, IsActived bit);
CREATE TABLE dbo.tb_Base_Serv2Type (Id int PRIMARY KEY, ServKindId int, Code varchar(20), NameLtId int NOT NULL, IsDeleted bit, IsActived bit);
CREATE TABLE dbo.tb_Base_Serv3Name (Id int PRIMARY KEY, ServKindId int, Code varchar(20), NameLtId int NOT NULL, IsDeleted bit, IsActived bit, IsSale bit);
CREATE TABLE dbo.tb_Base_Services (ServNameId int, ServItemId int, IsDeleted bit, IsActived bit, SortIndex int);
CREATE TABLE dbo.tb_Base_Serv4Item (Id int PRIMARY KEY, NameLtId int NOT NULL, ServKindId int, Code varchar(20), IsDeleted bit, IsActived bit);
CREATE TABLE dbo.tb_Base_Serv4ItemAttn (Id int PRIMARY KEY, ServItemId bigint, AttnType varchar(100), NameLtId int NULL, IsNeedful bit NOT NULL, NeAudit bit, NeExtract bit,
    IsDeleted bit, SortIndex int);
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
INSERT dbo.tb_Base_Serv4Item VALUES (1,1,1,'HYCG',0,1),(2,1,1,'HYPS',0,1);
INSERT dbo.tb_Base_Services VALUES (1,1,0,1,1);
INSERT dbo.tb_Base_Serv3Name VALUES (2,1,'BOTH',2,0,1,1);
INSERT dbo.tb_Base_Services VALUES (2,1,0,1,1),(2,2,0,1,2),(1,2,0,0,2);
INSERT dbo.tb_Base_Serv4ItemAttn (Id,ServItemId,AttnType,NameLtId,IsNeedful,NeAudit,NeExtract,IsDeleted,SortIndex) VALUES
    (11,1,'Bill',1757,1,1,1,NULL,1),(12,1,'Removed',NULL,1,0,0,1,2),(21,2,'Proof',NULL,0,1,0,0,1);
ALTER TABLE dbo.tb_Logs_Login ADD CONSTRAINT CK_Test_Login CHECK (LoginType <> 'invalid');
CREATE TABLE dbo.tb_Base_Serv5Status (Id int PRIMARY KEY, ServKindId int, ServTypeId int,
    StatusLevel tinyint, ObjectType int, Statusi int NULL, Statuss varchar(50), NameLtId int,
    DisColor varchar(50), IsActived bit, IsVisibled bit, IsFinished bit, SortIndex tinyint, IsDeleted bit);
INSERT dbo.tb_Base_Serv5Status VALUES (1,1,0,2,1,30,'Sea.Clearing',1,'cyan',1,1,0,40,0);
ALTER TABLE dbo.tb_Base_Serv5Status ADD ParentId int NOT NULL DEFAULT 0,NxStatusiY int NOT NULL DEFAULT 0,NxStatusiN int NOT NULL DEFAULT 0,CanCancel bit NOT NULL DEFAULT 0;
ALTER TABLE dbo.tb_Base_Serv5Status ADD ServItemId int NOT NULL DEFAULT 0;
UPDATE dbo.tb_Base_Serv5Status SET ServItemId=1 WHERE Id=1;

GO
CREATE TABLE dbo.tb_Basc_Codex (Code varchar(50), IsActived bit, IsDeleted bit);
INSERT dbo.tb_Basc_Codex VALUES ('OrderNoHY', 1, 0);
CREATE TABLE dbo.TestOrderNumbers (Id int identity primary key, Code varchar(50));
GO
CREATE PROCEDURE dbo.sspBascCodexGenerate @Code varchar(50), @Codex varchar(50) OUTPUT AS
BEGIN
    SET NOCOUNT ON;
    INSERT dbo.TestOrderNumbers (Code) VALUES (@Code);
    SET @Codex = CONCAT('HY-TEST-', SCOPE_IDENTITY());
END;
