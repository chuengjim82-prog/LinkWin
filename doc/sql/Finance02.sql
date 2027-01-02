-- 02 资金日记账及业务单据。先执行 Finance01.sql 和现有资金账户升级。
SET XACT_ABORT ON;
IF DB_NAME()<>'LinkWinFmis' OR OBJECT_ID('dbo.tb_Base_AccountFund','U') IS NULL THROW 52100,N'请检查资金账户版本',1;
BEGIN TRAN;
IF OBJECT_ID('dbo.tb_Fund_Journal','U') IS NULL
CREATE TABLE dbo.tb_Fund_Journal(
    Id int IDENTITY PRIMARY KEY, CompanyId int NOT NULL, AccountFundId int NOT NULL,
    Currency varchar(3) NOT NULL, Amount decimal(20,2) NOT NULL CHECK(Amount<>0),
    BalanceBefore decimal(20,2) NOT NULL, BalanceAfter decimal(20,2) NOT NULL,
    SourceType varchar(20) NOT NULL, SourceId int NOT NULL, Leg tinyint NOT NULL,
    BusinessDate date NOT NULL, Evidence nvarchar(250) NOT NULL,
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    UNIQUE(SourceType,SourceId,Leg), CHECK(BalanceAfter=BalanceBefore+Amount)
);
IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID('dbo.tb_Fund_Journal') AND name='IX_Journal_Account')
    CREATE INDEX IX_Journal_Account ON dbo.tb_Fund_Journal(AccountFundId,BusinessDate,Id);
IF OBJECT_ID('dbo.tb_Fund_Freeze','U') IS NULL
CREATE TABLE dbo.tb_Fund_Freeze(
    Id int IDENTITY PRIMARY KEY, CompanyId int NOT NULL, AccountFundId int NOT NULL,
    PayOrderId int NOT NULL, RequestId uniqueidentifier NOT NULL UNIQUE,
    Currency varchar(3) NOT NULL, Amount decimal(20,2) NOT NULL CHECK(Amount>0),
    PaidAmount decimal(20,2) NOT NULL DEFAULT 0, ReleasedAmount decimal(20,2) NOT NULL DEFAULT 0,
    CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdateTime datetime2(3), RowVer rowversion,
    CHECK(PaidAmount>=0 AND ReleasedAmount>=0 AND PaidAmount+ReleasedAmount<=Amount)
);
IF OBJECT_ID('dbo.tb_Fund_Transfer','U') IS NULL
CREATE TABLE dbo.tb_Fund_Transfer(
    Id int IDENTITY PRIMARY KEY, CompanyId int NOT NULL, AccountFundId int NOT NULL,
    RequestId uniqueidentifier NOT NULL UNIQUE, BusinessDate date NOT NULL,
    TargetId int NOT NULL CHECK(TargetId>0),
    Currency varchar(3) NOT NULL, Amount decimal(20,2) NOT NULL,
    Evidence nvarchar(250) NOT NULL, CreatorId int NOT NULL,
    CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.tb_Fund_Exchange','U') IS NULL
CREATE TABLE dbo.tb_Fund_Exchange(
    Id int IDENTITY PRIMARY KEY, CompanyId int NOT NULL, AccountFundId int NOT NULL,
    RequestId uniqueidentifier NOT NULL UNIQUE, BusinessDate date NOT NULL,
    TargetId int NOT NULL, TargetAmount decimal(20,2) NOT NULL CHECK(TargetAmount>0), TargetCurrency varchar(3) NOT NULL,
    Currency varchar(3) NOT NULL, Amount decimal(20,2) NOT NULL,
    Evidence nvarchar(250) NOT NULL, CreatorId int NOT NULL,
    CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.tb_Fund_Other','U') IS NULL
CREATE TABLE dbo.tb_Fund_Other(
    Id int IDENTITY PRIMARY KEY, CompanyId int NOT NULL, AccountFundId int NOT NULL,
    RequestId uniqueidentifier NOT NULL UNIQUE, BusinessDate date NOT NULL,
    FundItemId int NOT NULL,
    Currency varchar(3) NOT NULL, Amount decimal(20,2) NOT NULL,
    Evidence nvarchar(250) NOT NULL, CreatorId int NOT NULL,
    CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.tb_Fund_Inventory','U') IS NULL
CREATE TABLE dbo.tb_Fund_Inventory(
    Id int IDENTITY PRIMARY KEY, CompanyId int NOT NULL, AccountFundId int NOT NULL,
    RequestId uniqueidentifier NOT NULL UNIQUE, BusinessDate date NOT NULL,
    BookAmount decimal(20,2) NOT NULL,
    Currency varchar(3) NOT NULL, Amount decimal(20,2) NOT NULL,
    Evidence nvarchar(250) NOT NULL, CreatorId int NOT NULL,
    CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
COMMIT;
GO
-- 仅供已验证来源且持有事务的内部过程调用。正数收入，负数支出。
CREATE OR ALTER PROCEDURE dbo.usp_Fund_Post
    @company int,@account int,@currency varchar(3),@delta decimal(20,2),@kind varchar(20),
    @source int,@leg tinyint,@day date,@proof nvarchar(250),@uid int,@release decimal(20,2)=0
AS
BEGIN
    SET NOCOUNT ON;
    IF @@TRANCOUNT=0 THROW 52101,N'记账需要业务事务',1;
    IF @delta=0 OR @release<0 OR (@release>0 AND (@kind<>'Payment' OR @release<>-@delta))
        THROW 52102,N'记账金额错误',1;
    DECLARE @before decimal(20,2),@now datetime2(3)=SYSUTCDATETIME();
    SELECT @before=CalcAmount FROM dbo.tb_Base_AccountFund WITH(UPDLOCK,HOLDLOCK)
        WHERE Id=@account AND CompanyId=@company AND Currency=@currency AND IsDeleted=0 AND Statusi=1
          AND OpenDate<=@day AND FrozenAmount>=@release
          AND (@delta>0 OR AllowMinus=1 OR CalcAmount-FrozenAmount+@release+@delta>=0);
    IF @before IS NULL THROW 52103,N'账户不可用或可用余额不足',1;
    INSERT dbo.tb_Fund_Journal(CompanyId,AccountFundId,Currency,Amount,BalanceBefore,BalanceAfter,
        SourceType,SourceId,Leg,BusinessDate,Evidence,CreatorId,CreateTime)
    VALUES(@company,@account,@currency,@delta,@before,@before+@delta,@kind,@source,@leg,@day,@proof,@uid,@now);
    UPDATE dbo.tb_Base_AccountFund SET CalcAmount=CalcAmount+@delta,FrozenAmount=FrozenAmount-@release,
        LastPostingTime=@now WHERE Id=@account;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_Fund_Execute
    @request uniqueidentifier,@kind varchar(20),@account int,@target int,@item int,
    @amount decimal(20,2),@received decimal(20,2),@day date,@proof nvarchar(250),@uid int
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    IF @kind NOT IN ('Transfer','Exchange','Other','Inventory') OR @amount<0
        OR (@kind<>'Inventory' AND @amount=0) OR NULLIF(TRIM(@proof),'') IS NULL
        THROW 52104,N'请核对单据类型、金额及凭证',1;
    BEGIN TRAN;
    DECLARE @id int,@company int,@cur varchar(3),@to varchar(3),@book decimal(20,2),
        @delta decimal(20,2)=-@amount,@direction tinyint,@lock int,@resource nvarchar(100)=CONCAT('FMIS.Fund.',@request);
    EXEC @lock=sys.sp_getapplock @Resource=@resource,@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=5000;
    IF @lock<0 THROW 52105,N'请求处理中',1;
    IF @kind IN ('Transfer','Exchange')
    BEGIN
        IF @target=@account OR @target<=0 THROW 52106,N'请选择不同的目标账户',1;
        -- 先锁定较小主键，避免两账户相互转账时反向争锁。
        SELECT @id=Id FROM dbo.tb_Base_AccountFund WITH(UPDLOCK,HOLDLOCK)
            WHERE Id=IIF(@account<@target,@account,@target);
        SET @id=NULL;
    END;
    SELECT @company=a.CompanyId,@cur=a.Currency,@book=a.CalcAmount FROM dbo.tb_Base_AccountFund a WITH(UPDLOCK,HOLDLOCK)
    JOIN dbo.tb_Fins_Company f WITH(HOLDLOCK) ON f.CompanyId=a.CompanyId AND f.IsActived=1 AND f.OpenDate<=@day
    JOIN LinkWinBase.dbo.tb_Basc_Company c ON c.Id=f.CompanyId AND c.IsActived=1 AND c.IsDeleted=0
    WHERE a.Id=@account AND a.Statusi=1 AND a.IsDeleted=0 AND a.OpenDate<=@day
        AND ((@kind='Inventory' AND a.AccountType IN(3,4) AND a.ReconcilerId=@uid)
             OR (@kind<>'Inventory' AND a.MakerId=@uid));
    IF @company IS NULL THROW 52107,N'无权操作该账户或账户未启用',1;

    SELECT @id=Id FROM (
        SELECT Id,CreatorId,RequestId,AccountFundId,Amount,BusinessDate,Evidence,'Transfer' Kind,TargetId Target,0 Item,0 Received FROM dbo.tb_Fund_Transfer
        UNION ALL SELECT Id,CreatorId,RequestId,AccountFundId,Amount,BusinessDate,Evidence,'Exchange',TargetId,0,TargetAmount FROM dbo.tb_Fund_Exchange
        UNION ALL SELECT Id,CreatorId,RequestId,AccountFundId,ABS(Amount),BusinessDate,Evidence,'Other',0,FundItemId,0 FROM dbo.tb_Fund_Other
        UNION ALL SELECT Id,CreatorId,RequestId,AccountFundId,Amount,BusinessDate,Evidence,'Inventory',0,0,0 FROM dbo.tb_Fund_Inventory
    ) x WHERE RequestId=@request AND CreatorId=@uid AND AccountFundId=@account AND Kind=@kind
        AND Amount=@amount AND BusinessDate=@day AND Evidence=@proof AND Target=@target AND Item=@item AND Received=@received;
    IF @id IS NOT NULL
    BEGIN
        COMMIT;
        SELECT @id;
        RETURN;
    END;
    IF EXISTS(SELECT 1 FROM dbo.tb_Fund_Transfer WHERE RequestId=@request)
        OR EXISTS(SELECT 1 FROM dbo.tb_Fund_Exchange WHERE RequestId=@request)
        OR EXISTS(SELECT 1 FROM dbo.tb_Fund_Inventory WHERE RequestId=@request)
        OR EXISTS(SELECT 1 FROM dbo.tb_Fund_Other WHERE RequestId=@request)
        THROW 52108,N'重复请求的内容不一致',1;
    IF @kind IN ('Transfer','Exchange')
    BEGIN
        SELECT @to=Currency FROM dbo.tb_Base_AccountFund WITH(UPDLOCK,HOLDLOCK)
          WHERE Id=@target AND CompanyId=@company AND IsDeleted=0 AND Statusi=1 AND OpenDate<=@day;
        IF @to IS NULL OR (@kind='Transfer' AND @to<>@cur) OR (@kind='Exchange' AND (@to=@cur OR @received<=0))
            THROW 52109,N'请核对目标账户、币种及到账金额',1;
        IF @kind='Transfer'
        BEGIN
            INSERT dbo.tb_Fund_Transfer(CompanyId,AccountFundId,RequestId,BusinessDate,TargetId,Currency,Amount,Evidence,CreatorId)
                VALUES(@company,@account,@request,@day,@target,@cur,@amount,@proof,@uid);
            SET @received=@amount;
        END
        ELSE
            INSERT dbo.tb_Fund_Exchange(CompanyId,AccountFundId,RequestId,BusinessDate,TargetId,TargetAmount,TargetCurrency,Currency,Amount,Evidence,CreatorId)
                VALUES(@company,@account,@request,@day,@target,@received,@to,@cur,@amount,@proof,@uid);
        SET @id=SCOPE_IDENTITY();
        EXEC dbo.usp_Fund_Post @company,@account,@cur,@delta,@kind,@id,1,@day,@proof,@uid;
        EXEC dbo.usp_Fund_Post @company,@target,@to,@received,@kind,@id,2,@day,@proof,@uid;
    END
    ELSE IF @kind='Other'
    BEGIN
        SELECT @direction=Direction FROM dbo.tb_Base_FundItem WITH(HOLDLOCK) WHERE Id=@item AND IsActived=1;
        IF @direction IS NULL THROW 52110,N'收支项目不可用',1;
        SET @delta=IIF(@direction=1,@amount,-@amount);
        INSERT dbo.tb_Fund_Other(CompanyId,AccountFundId,RequestId,BusinessDate,FundItemId,Currency,Amount,Evidence,CreatorId)
            VALUES(@company,@account,@request,@day,@item,@cur,@delta,@proof,@uid);
        SET @id=SCOPE_IDENTITY();
        EXEC dbo.usp_Fund_Post @company,@account,@cur,@delta,@kind,@id,1,@day,@proof,@uid;
    END
    ELSE
    BEGIN
        INSERT dbo.tb_Fund_Inventory(CompanyId,AccountFundId,RequestId,BusinessDate,BookAmount,Currency,Amount,Evidence,CreatorId)
            VALUES(@company,@account,@request,@day,@book,@cur,@amount,@proof,@uid);
        SET @id=SCOPE_IDENTITY();
    END;
    COMMIT;
    SELECT @id;
END;
GO
