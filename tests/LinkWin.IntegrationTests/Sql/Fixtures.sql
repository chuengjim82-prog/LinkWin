-- Synthetic dependencies for the order schema and lookup queries.
CREATE TABLE dbo.tb_Base_Customer (Id int PRIMARY KEY, Code varchar(20), NameCn nvarchar(50), IsDeleted bit, IsActived bit, SaleManId int NULL, MercherId int NULL);
CREATE TABLE dbo.tb_Base_Supplier (Id int PRIMARY KEY, Code varchar(20), NameLtId int, IsDeleted bit, IsActived bit);
INSERT dbo.tb_Base_Supplier VALUES (9,'AG',9,0,1), (12,'S1',12,0,1), (13,'S2',13,0,0), (14,'S3',14,1,1);
ALTER TABLE dbo.tb_Base_Supplier ADD NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS NULL;
CREATE TABLE dbo.tb_Base_SuppType (SupplierId int, SuppType varchar(50), IsActived bit, IsDeleted bit);
INSERT dbo.tb_Base_SuppType VALUES (9,'CustAgent',1,0), (12,'Shipping',1,0), (13,'Shipping',1,0), (14,'Shipping',1,0);
GO
CREATE VIEW dbo.vw_Base_Supplier AS
SELECT Id, Code, NameLtId, NameLtCn, (SELECT STRING_AGG(SuppType, ',') FROM dbo.tb_Base_SuppType
    WHERE SupplierId=s.Id AND IsActived=1 AND IsDeleted=0) SuppType
FROM dbo.tb_Base_Supplier s
WHERE IsDeleted = 0 AND IsActived = 1;
GO
CREATE VIEW dbo.vw_Base_SuppCustoms AS
SELECT 23 AS Id, 'C1' AS Code, 23 AS NameLtId;
GO
CREATE VIEW dbo.vw_Base_SuppShipping AS
SELECT s.* FROM dbo.vw_Base_Supplier AS s
JOIN dbo.tb_Base_SuppType AS t ON t.SupplierId = s.Id
WHERE t.SuppType = 'Shipping' AND t.IsDeleted = 0 AND t.IsActived = 1;
GO
CREATE TABLE dbo.tb_Base_Consignee (Id int PRIMARY KEY, Code varchar(20), NameEn nvarchar(50), NameLc nvarchar(50),
    Address nvarchar(255), CustVatNo varchar(30), IsDeleted bit, IsActived bit);
CREATE TABLE dbo.vw_Base_SuppCustAgent (Id int PRIMARY KEY, Code varchar(50), NameLtId int);
INSERT dbo.vw_Base_SuppCustAgent VALUES (9,'AG',9);
CREATE TABLE dbo.tb_Base_CustPort (Id int PRIMARY KEY, Code varchar(50), NameLtId int, Num int, IsActived bit, IsDeleted bit, SortIndex int);
CREATE TABLE dbo.tb_Base_Serv1Kind (Id int PRIMARY KEY, Code varchar(20), NameLtId int NOT NULL, IsDeleted bit, IsActived bit);
CREATE TABLE dbo.tb_Base_Serv2Type (Id int PRIMARY KEY, ServKindId int, Code varchar(20), NameLtId int NOT NULL, IsDeleted bit, IsActived bit);
CREATE TABLE dbo.tb_Base_Serv3Name (Id int PRIMARY KEY, ServKindId int, Code varchar(20), NameLtId int NOT NULL, IsDeleted bit, IsActived bit, IsSale bit);
CREATE TABLE dbo.tb_Base_Services (ServNameId int, ServItemId int, IsDeleted bit, IsActived bit, SortIndex int);
CREATE TABLE dbo.tb_Base_Serv4Item (Id int PRIMARY KEY, NameLtId int NOT NULL, ServKindId int, Code varchar(20), IsDeleted bit, IsActived bit);
CREATE TABLE dbo.tb_Base_Serv5Attn (Id int PRIMARY KEY,ServKindId int,AttnType varchar(100),NameLtId int,
    NeExtract bit,OcrAction varchar(64),IsActived bit NOT NULL DEFAULT 1,IsDeleted bit NOT NULL DEFAULT 0);
CREATE TABLE dbo.tb_Base_Serv4ItemAttn (Id int PRIMARY KEY, ServKindId int NOT NULL, ServStatusId int NULL, ServItemId int NOT NULL,
    ServAttnId int NOT NULL,ServTypeId int NOT NULL DEFAULT 0,IsNeedful bit NOT NULL, NeAudit bit,IsDeleted bit, SortIndex int);
CREATE TABLE dbo.tb_Base_Serv4ItemCost (Id int PRIMARY KEY, ServKindId int NOT NULL DEFAULT 1, ServStatusId int NULL, ServItemId int, FeeItemId int, PayType int,
    IsRequired bit, IsDeleted bit, SortIndex int);
CREATE TABLE dbo.tb_Finis_FeeUnit (Id int PRIMARY KEY, NameLtId int NOT NULL, IsDeleted bit, IsActived bit);
CREATE TABLE dbo.tb_Finis_FeeItem (Id int PRIMARY KEY, NameLtId int NOT NULL, FeeUnitId int, IsDeleted bit, IsActived bit, SortIndex int);
CREATE TABLE dbo.tb_Base_CsReceiver (Id int PRIMARY KEY);

INSERT dbo.tb_Base_Customer VALUES (1,'CUSTOMER',N'测试客户',0,1,NULL,NULL);
INSERT dbo.tb_Base_Consignee VALUES (1,'CC','alpha','local',NULL,NULL,0,1),(2,'DD','deleted','other',NULL,NULL,1,1);
INSERT dbo.tb_Base_CustPort VALUES (1,'PP',1,10,1,0,1),(3,'JEDDAH',2,30,1,0,2);
INSERT dbo.tb_Base_Serv1Kind VALUES (1,'HY',1,0,1);
INSERT dbo.tb_Base_Serv2Type VALUES (1,1,'JZX',1,0,1);
INSERT dbo.tb_Base_Serv3Name VALUES (1,1,'TEST',1,0,1,1);
INSERT dbo.tb_Base_Serv4Item VALUES (1,1,1,'HYCG',0,1),(2,1,1,'HYPS',0,1);
INSERT dbo.tb_Base_Services VALUES (1,1,0,1,1);
INSERT dbo.tb_Base_Serv3Name VALUES (2,1,'BOTH',2,0,1,1);
INSERT dbo.tb_Base_Services VALUES (2,1,0,1,1),(2,2,0,1,2),(1,2,0,0,2);
INSERT dbo.tb_Base_Serv5Attn(Id,ServKindId,AttnType,NameLtId,NeExtract,OcrAction) VALUES
    (11,1,'Bill',1757,1,'BL'),(12,1,'Removed',NULL,0,NULL),(21,0,'Proof',NULL,0,NULL);
INSERT dbo.tb_Base_Serv4ItemAttn (Id,ServKindId,ServItemId,ServAttnId,IsNeedful,NeAudit,IsDeleted,SortIndex) VALUES
    (11,1,1,11,1,1,NULL,1),(12,1,1,12,1,0,1,2),(21,1,2,21,0,1,0,1);
ALTER TABLE dbo.tb_Logs_Login ADD CONSTRAINT CK_Test_Login CHECK (LoginType <> 'invalid');
CREATE TABLE dbo.tb_Base_Serv6Status (Id int PRIMARY KEY, ServKindId int, ServTypeId int,
    StatusLevel tinyint, ObjectType int, Statusi int NULL, Statuss varchar(50), NameLtId int,
    DisColor varchar(50), IsActived bit, IsVisibled bit, IsFinished bit, SortIndex tinyint, IsDeleted bit);
INSERT dbo.tb_Base_Serv6Status (Id,ServKindId,ServTypeId,StatusLevel,ObjectType,Statusi,Statuss,NameLtId,DisColor,IsActived,IsVisibled,IsFinished,SortIndex,IsDeleted) VALUES (1,1,0,2,1,30,'Sea.Clearing',1,'cyan',1,1,0,40,0);
ALTER TABLE dbo.tb_Base_Serv6Status ADD ParentId int NOT NULL DEFAULT 0,NxStatusiY int NOT NULL DEFAULT 0,NxStatusiN int NOT NULL DEFAULT 0,CanCancel bit NOT NULL DEFAULT 0;
ALTER TABLE dbo.tb_Base_Serv6Status ADD ServItemId int NOT NULL DEFAULT 0;
GO
UPDATE dbo.tb_Base_Serv6Status SET ServItemId=1 WHERE Id=1;

GO
CREATE TABLE dbo.tb_Basc_Codex (Code varchar(50), IsActived bit, IsDeleted bit);
INSERT dbo.tb_Basc_Codex VALUES ('OrderNoHY', 1, 0);
ALTER TABLE dbo.tb_Base_Serv1Kind ADD NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS NULL;
ALTER TABLE dbo.tb_Base_Serv2Type ADD NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS NULL, DetailType tinyint NOT NULL DEFAULT(3);
ALTER TABLE dbo.tb_Base_Serv3Name ADD NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS NULL;
ALTER TABLE dbo.tb_Base_Serv4Item ADD NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS NULL;
ALTER TABLE dbo.tb_Base_Serv5Attn ADD NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS NULL;
ALTER TABLE dbo.tb_Base_Serv6Status ADD NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS NULL;
ALTER TABLE dbo.tb_Base_CustPort ADD NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS NULL;
ALTER TABLE dbo.tb_Finis_FeeItem ADD NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS NULL, SuppType varchar(50) DEFAULT 'Shipping';
ALTER TABLE dbo.tb_Finis_FeeUnit ADD NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS NULL;
ALTER TABLE dbo.tb_Base_Serv3Name ADD IsBuy bit NOT NULL DEFAULT 1,
    SortIndex int NOT NULL DEFAULT 0, Remark nvarchar(255),
    CreatorId int NOT NULL DEFAULT 1, CreatorNic nvarchar(50), CreateTime datetime NOT NULL DEFAULT GETDATE(),
    UpdaterId int, UpdaterNic nvarchar(50), UpdateTime datetime,
    DeleterId int, DeleterNic nvarchar(50), DeleteTime datetime;
CREATE TABLE dbo.tb_Finis_FeeItemXs (FeeItemXId int, ServTypeId int, IsDeleted bit NOT NULL DEFAULT 0);
INSERT dbo.tb_Finis_FeeItemXs(FeeItemXId,ServTypeId) VALUES (32,11),(32,13),(33,12),(34,11),(35,11),(36,11);
INSERT dbo.tb_Finis_FeeItemXs VALUES (32,12,1);
CREATE TABLE dbo.vw_Finis_FeeItemX (
    ServItemId bigint, FeeItemId int,ServKindId int,IsCommon bit,FeeItemIsActived bit,IsBuy bit,IsSale bit,IsDeleted bit,Id int);
INSERT dbo.vw_Finis_FeeItemX VALUES
  (1,30,1,1,1,1,1,0,30),
  (1,31,1,1,1,1,0,0,31),(1,32,1,0,1,1,1,0,32),(1,33,1,0,1,1,1,0,33),
  (1,34,2,0,1,1,1,0,34),(1,35,1,0,0,1,1,0,35),(1,36,1,0,1,0,1,0,36),(1,37,1,1,1,1,1,1,37),
  (0,38,1,1,1,1,1,0,38),(2,39,1,1,1,1,1,0,39),(1,40,1,1,1,1,1,0,40);
INSERT dbo.tb_Finis_FeeItem(Id,NameLtId,IsDeleted,IsActived,SortIndex)
SELECT FeeItemId,FeeItemId,CASE WHEN FeeItemId=40 THEN 1 ELSE 0 END,FeeItemIsActived,0
FROM dbo.vw_Finis_FeeItemX;
CREATE TABLE dbo.TestOrderNumbers (Id int identity primary key, Code varchar(50));
GO
CREATE PROCEDURE dbo.sspBascCodexGenerate @Code varchar(50), @Codex varchar(50) OUTPUT AS
BEGIN
    SET NOCOUNT ON;
    INSERT dbo.TestOrderNumbers (Code) VALUES (@Code);
    SET @Codex = CONCAT('HY-TEST-', SCOPE_IDENTITY());
END;
