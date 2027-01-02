-- FMIS 01 基础资料。公司、人员和业务档案均为逻辑关联。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> 'LinkWinFmis' THROW 52000,N'请连接 LinkWinFmis',1;
BEGIN TRAN;

-- 公司财务设置
IF OBJECT_ID('dbo.tb_Fins_Company','U') IS NULL
CREATE TABLE dbo.tb_Fins_Company (
    Id int IDENTITY PRIMARY KEY,
    CompanyId int NOT NULL,
    BaseCurrency varchar(3) NOT NULL,
    OpenDate date NOT NULL,
    IsActived bit NOT NULL,
    CreatorId int NOT NULL, CreatorNic nvarchar(100) NOT NULL, CreateTime datetime2(3) NOT NULL,
    UpdaterId int NULL, UpdaterNic nvarchar(100) NULL, UpdateTime datetime2(3) NULL,
    RowVer rowversion NOT NULL,
    CONSTRAINT UQ_tb_Fins_Company UNIQUE (CompanyId)
);

-- 往来方管理
IF OBJECT_ID('dbo.tb_Base_PartyInfo','U') IS NULL
CREATE TABLE dbo.tb_Base_PartyInfo (
    Id int IDENTITY PRIMARY KEY,
    PartyType tinyint NOT NULL,
    SourceId int NOT NULL,
    Code nvarchar(100) NOT NULL,
    Name nvarchar(250) NOT NULL,
    IsActived bit NOT NULL,
    CreatorId int NOT NULL, CreatorNic nvarchar(100) NOT NULL, CreateTime datetime2(3) NOT NULL,
    UpdaterId int NULL, UpdaterNic nvarchar(100) NULL, UpdateTime datetime2(3) NULL,
    RowVer rowversion NOT NULL,
    CONSTRAINT UQ_tb_Base_PartyInfo UNIQUE (PartyType,SourceId),
    CHECK (PartyType IN (1,2,3) AND SourceId>0)
);

-- 结算设置
IF OBJECT_ID('dbo.tb_Base_PartySetting','U') IS NULL
CREATE TABLE dbo.tb_Base_PartySetting (
    Id int IDENTITY PRIMARY KEY,
    CompanyId int NOT NULL,
    PartyId int NOT NULL,
    Currency varchar(3) NOT NULL,
    Terms tinyint NOT NULL,
    CreditDays int NOT NULL,
    NeedStatement bit NOT NULL,
    AllowPrepay bit NOT NULL,
    IsActived bit NOT NULL,
    CreatorId int NOT NULL, CreatorNic nvarchar(100) NOT NULL, CreateTime datetime2(3) NOT NULL,
    UpdaterId int NULL, UpdaterNic nvarchar(100) NULL, UpdateTime datetime2(3) NULL,
    RowVer rowversion NOT NULL,
    CONSTRAINT UQ_tb_Base_PartySetting UNIQUE (CompanyId,PartyId),
    CHECK (CreditDays BETWEEN 0 AND 3650 AND Terms IN (1,2,3,4))
);

-- 收付款账户
IF OBJECT_ID('dbo.tb_Base_PartyAccount','U') IS NULL
CREATE TABLE dbo.tb_Base_PartyAccount (
    Id int IDENTITY PRIMARY KEY,
    CompanyId int NOT NULL,
    PartyId int NOT NULL,
    Currency varchar(3) NOT NULL,
    Bank nvarchar(250) NOT NULL,
    AccountName nvarchar(250) NOT NULL,
    AccountNum nvarchar(100) NOT NULL,
    IsDefault bit NOT NULL,
    IsActived bit NOT NULL,
    CreatorId int NOT NULL, CreatorNic nvarchar(100) NOT NULL, CreateTime datetime2(3) NOT NULL,
    UpdaterId int NULL, UpdaterNic nvarchar(100) NULL, UpdateTime datetime2(3) NULL,
    RowVer rowversion NOT NULL,
    CONSTRAINT UQ_tb_Base_PartyAccount UNIQUE (CompanyId,PartyId,Currency,AccountNum)
);

-- 客户供应商关联
IF OBJECT_ID('dbo.tb_Base_PartyRelation','U') IS NULL
CREATE TABLE dbo.tb_Base_PartyRelation (
    Id int IDENTITY PRIMARY KEY,
    CompanyId int NOT NULL,
    CustomerPartyId int NOT NULL,
    SupplierPartyId int NOT NULL,
    IsActived bit NOT NULL,
    CreatorId int NOT NULL, CreatorNic nvarchar(100) NOT NULL, CreateTime datetime2(3) NOT NULL,
    UpdaterId int NULL, UpdaterNic nvarchar(100) NULL, UpdateTime datetime2(3) NULL,
    RowVer rowversion NOT NULL,
    CONSTRAINT UQ_tb_Base_PartyRelation UNIQUE (CompanyId,CustomerPartyId,SupplierPartyId),
    CHECK (CustomerPartyId<>SupplierPartyId)
);

-- 资金收支项目
IF OBJECT_ID('dbo.tb_Base_FundItem','U') IS NULL
CREATE TABLE dbo.tb_Base_FundItem (
    Id int IDENTITY PRIMARY KEY,
    Code nvarchar(100) NOT NULL,
    NameLtId int NOT NULL UNIQUE,
    NameLtCn nvarchar(250) NOT NULL,
    Direction tinyint NOT NULL,
    IsActived bit NOT NULL,
    CreatorId int NOT NULL, CreatorNic nvarchar(100) NOT NULL, CreateTime datetime2(3) NOT NULL,
    UpdaterId int NULL, UpdaterNic nvarchar(100) NULL, UpdateTime datetime2(3) NULL,
    RowVer rowversion NOT NULL,
    CONSTRAINT UQ_tb_Base_FundItem UNIQUE (Code),
    CHECK (Direction IN (1,2))
);

-- 汇率管理
IF OBJECT_ID('dbo.tb_Base_ExchangeRate','U') IS NULL
CREATE TABLE dbo.tb_Base_ExchangeRate (
    Id int IDENTITY PRIMARY KEY,
    CompanyId int NOT NULL,
    Currency varchar(3) NOT NULL,
    TargetCurrency varchar(3) NOT NULL,
    RateDate date NOT NULL,
    Rate decimal(20,10) NOT NULL,
    IsActived bit NOT NULL,
    CreatorId int NOT NULL, CreatorNic nvarchar(100) NOT NULL, CreateTime datetime2(3) NOT NULL,
    UpdaterId int NULL, UpdaterNic nvarchar(100) NULL, UpdateTime datetime2(3) NULL,
    RowVer rowversion NOT NULL,
    CONSTRAINT UQ_tb_Base_ExchangeRate UNIQUE (CompanyId,Currency,TargetCurrency,RateDate),
    CHECK (Rate>0 AND Currency<>TargetCurrency)
);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID('dbo.tb_Base_PartyAccount') AND name='UX_PartyAccount_Default')
    CREATE UNIQUE INDEX UX_PartyAccount_Default ON dbo.tb_Base_PartyAccount(CompanyId,PartyId,Currency)
        WHERE IsDefault=1 AND IsActived=1;
COMMIT;
GO
-- 来源停用时保留财务主键。只同步编码和名称，避免复制登录凭证或个人联系方式。
CREATE OR ALTER PROCEDURE dbo.usp_Fins_SyncParty @uid int
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @nic nvarchar(100)=(SELECT NickName FROM LinkWinBase.dbo.tb_Auth_User
        WHERE Id=@uid AND IsDeleted=0 AND IsActived=1);
    IF @nic IS NULL THROW 52001,N'无效同步操作人',1;
    DECLARE @src TABLE(PartyType tinyint,SourceId int,Code nvarchar(100),Name nvarchar(250),
        IsActived bit, PRIMARY KEY(PartyType,SourceId));
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock=sys.sp_getapplock @Resource='FMIS.PartySync',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 52002,N'往来方同步繁忙',1;
    INSERT @src
    SELECT 1,Id,Code,COALESCE(NULLIF(NameCn,''),NameEn),IsActived
        FROM LinkWinBzss.dbo.tb_Base_Customer WHERE IsDeleted=0;
    INSERT @src
    SELECT 2,Id,Code,NameLtCn,IsActived FROM LinkWinBzss.dbo.tb_Base_Supplier WHERE IsDeleted=0;
    INSERT @src
    SELECT 3,u.Id,e.EmpCode,e.EmpName,u.IsActived
        FROM LinkWinBase.dbo.tb_Auth_User u
        CROSS APPLY (SELECT TOP(1) EmpCode,EmpName FROM LinkWinBase.dbo.tb_Auth_Employee
            WHERE AuthUserId=u.Id AND IsDeleted=0 AND EmpStatus=1 ORDER BY Id DESC) e
        WHERE u.IsDeleted=0;

    UPDATE p SET Code=ISNULL(s.Code,p.Code),Name=ISNULL(s.Name,p.Name),IsActived=ISNULL(s.IsActived,0),
        UpdaterId=@uid,UpdaterNic=@nic,UpdateTime=SYSUTCDATETIME()
    FROM dbo.tb_Base_PartyInfo p LEFT JOIN @src s ON p.PartyType=s.PartyType AND p.SourceId=s.SourceId
    WHERE p.IsActived<>ISNULL(s.IsActived,0) OR p.Code COLLATE Latin1_General_100_BIN2<>s.Code
        OR p.Name COLLATE Latin1_General_100_BIN2<>s.Name;
    INSERT dbo.tb_Base_PartyInfo(PartyType,SourceId,Code,Name,IsActived,CreatorId,CreatorNic,CreateTime)
    SELECT PartyType,SourceId,Code,Name,IsActived,@uid,@nic,SYSUTCDATETIME() FROM @src s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Base_PartyInfo p WHERE p.PartyType=s.PartyType AND p.SourceId=s.SourceId);
    COMMIT;
END;
GO
