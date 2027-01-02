-- 共用请求日志防止同一动作网络重试。按公司串行分配，跨账户写入复用资金过程。
IF DB_NAME()<>'LinkWinFmis' THROW 52200,N'请连接 LinkWinFmis',1;
IF OBJECT_ID('dbo.tb_Fins_Request','U') IS NULL
CREATE TABLE dbo.tb_Fins_Request(Id int IDENTITY PRIMARY KEY, RequestId uniqueidentifier NOT NULL UNIQUE,
    CompanyId int NOT NULL, ActionCode varchar(32) NOT NULL, ContentHash binary(32) NOT NULL,
    ResultId int NOT NULL, CreatorId int NOT NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME());
IF COL_LENGTH('dbo.tb_Pays_Order','RefundReceiptId') IS NULL
    ALTER TABLE dbo.tb_Pays_Order ADD RefundReceiptId int NULL;
IF COL_LENGTH('dbo.tb_Recs_Order','RefundPaymentId') IS NULL
    ALTER TABLE dbo.tb_Recs_Order ADD RefundPaymentId int NULL;
GO
CREATE OR ALTER PROCEDURE dbo.usp_Fins_Command
    @uid int,@request uniqueidentifier,@action varchar(32),@data nvarchar(max)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @co int=JSON_VALUE(@data,'$.companyId'),@id int=JSON_VALUE(@data,'$.sourceId'),
        @party int=JSON_VALUE(@data,'$.partyId'),@account int=JSON_VALUE(@data,'$.accountId'),
        @target int=JSON_VALUE(@data,'$.targetId'),@day date=JSON_VALUE(@data,'$.businessDate'),
        @amount decimal(20,2)=JSON_VALUE(@data,'$.amount'),@used decimal(20,2)=JSON_VALUE(@data,'$.received'),
        @proof nvarchar(250)=TRIM(JSON_VALUE(@data,'$.evidence')),@cur varchar(3)=JSON_VALUE(@data,'$.currency'),
        @actor varchar(50),@other int,@delta decimal(20,2),@lock int,@result int,@order int,@cost int,
        @source int,@item int,@total decimal(20,2),@rest decimal(20,2),@side char(2),@pay int,
        @type varchar(20),@second varchar(3),@state int,@hash binary(32)=HASHBYTES('SHA2_256',@data);
    SELECT @actor=u.NickName FROM LinkWinBase.dbo.tb_Auth_User u
    JOIN LinkWinBase.dbo.tb_Basc_Company c ON c.Id=@co AND c.IsDeleted=0 AND c.IsActived=1
    JOIN dbo.tb_Fins_Company f ON f.CompanyId=c.Id AND f.IsActived=1 AND f.OpenDate<=@day
    WHERE u.Id=@uid AND u.IsDeleted=0 AND u.IsActived=1 AND (u.IsAdmin=1 OR EXISTS(
        SELECT 1 FROM LinkWinBase.dbo.tb_Auth_Employee e WHERE e.AuthUserId=@uid AND e.IsDeleted=0 AND e.EmpStatus=1 AND e.CompanyId=@co));
    IF @actor IS NULL OR NULLIF(@proof,'') IS NULL OR @request IS NULL THROW 52301,N'检查公司权限、日期和凭证',1;
    BEGIN TRAN;
    DECLARE @resource nvarchar(100)=CONCAT('FMIS.Company.',@co);
    EXEC @lock=sys.sp_getapplock @Resource=@resource,@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=5000;
    IF @lock<0 THROW 52302,N'请稍后重试',1;
    SELECT @result=ResultId FROM dbo.tb_Fins_Request WITH(UPDLOCK,HOLDLOCK) WHERE RequestId=@request AND CompanyId=@co
        AND CreatorId=@uid AND ActionCode=@action AND ContentHash=@hash;
    IF @result IS NOT NULL BEGIN COMMIT; SELECT @result; RETURN; END;
    IF EXISTS(SELECT 1 FROM dbo.tb_Fins_Request WHERE RequestId=@request) THROW 52303,N'请求内容已变更',1;
    IF @action='Undo' AND NOT EXISTS(SELECT 1 FROM dbo.tb_Fins_WriteOff WHERE Id=@id AND CompanyId=@co
        AND (WriteOffType=3 OR WriteOffType=IIF(JSON_VALUE(@data,'$.scope')='RecWriteOff',1,2)))
        THROW 52327,N'核销记录不可撤销',1;
    IF @action='CustomerRefund'
    BEGIN
        -- 申请时占用原实收，取消时释放。审批、冻结和支付走普通付款流程。
        IF ISNULL(@amount,0)<=0 THROW 52305,N'退款金额无效',1;
        SELECT @party=o.PartyId,@cur=r.Currency FROM dbo.tb_Recs_Record r WITH(UPDLOCK,HOLDLOCK)
            JOIN dbo.tb_Recs_Order o ON o.Id=r.ReceivableOrderId
            JOIN dbo.tb_Base_PartyInfo p ON p.Id=o.PartyId AND p.PartyType=1 AND p.IsActived=1
            WHERE r.Id=@id AND o.CompanyId=@co AND o.Kind='Customer' AND r.Amount-r.Applied>=@amount;
        IF @@ROWCOUNT<>1 THROW 52325,N'请核对收款余额',1;
        UPDATE dbo.tb_Recs_Record SET Applied=Applied+@amount WHERE Id=@id;
        INSERT dbo.tb_Pays_Order(CompanyId,PartyId,Currency,Amount,PayType,RequestId,Remark,CreatorId,RefundReceiptId)
            VALUES(@co,@party,@cur,@amount,@action,@request,@proof,@uid,@id);
        SET @result=SCOPE_IDENTITY();
        INSERT dbo.tb_Pays_OrderItem(PayOrderId,Amount,CreatorId) VALUES(@result,@amount,@uid);
    END
    ELSE IF @action='SupplierRefund'
    BEGIN
        IF ISNULL(@amount,0)<=0 THROW 52305,N'退款金额无效',1;
        SELECT @party=r.PartyId,@cur=r.Currency FROM dbo.tb_Pays_Record r WITH(UPDLOCK,HOLDLOCK)
            JOIN dbo.tb_Fund_Freeze f ON f.Id=r.FreezeId
            JOIN dbo.tb_Pays_Order o ON o.Id=f.PayOrderId AND o.PayType='Prepay'
            JOIN dbo.tb_Base_AccountFund a ON a.Id=@account AND a.CompanyId=@co AND a.Currency=r.Currency AND a.MakerId=@uid
            WHERE r.Id=@id AND r.CompanyId=@co AND r.Amount-r.Applied>=@amount;
        IF @@ROWCOUNT<>1 THROW 52325,N'请核对预付余额或收款账户',1;
        UPDATE dbo.tb_Pays_Record SET Applied=Applied+@amount WHERE Id=@id;
        INSERT dbo.tb_Recs_Order(CompanyId,PartyId,Currency,Amount,Kind,RequestId,CreatorId,RefundPaymentId)
            VALUES(@co,@party,@cur,@amount,@action,@request,@uid,@id);
        SET @other=SCOPE_IDENTITY();
        INSERT dbo.tb_Recs_Record(ReceivableOrderId,AccountFundId,Amount,Currency,RequestId,BusinessDate,Evidence,CreatorId,Applied)
            VALUES(@other,@account,@amount,@cur,@request,@day,@proof,@uid,@amount);
        SET @result=SCOPE_IDENTITY();
        EXEC dbo.usp_Fund_Post @co,@account,@cur,@amount,'Receipt',@result,1,@day,@proof,@uid;
    END
    ELSE IF @action IN ('PayRequest','Prepay')
    BEGIN
        IF ISNULL(@amount,0)<=0 THROW 52305,N'付款金额无效',1;
        IF @action='PayRequest'
        BEGIN
            SET @party=NULL;
            SELECT @party=b.PartyId,@order=b.OrderId,@cur=b.Currency,@rest=i.Amount-i.Applied
            FROM dbo.tb_Fins_Bill b WITH(UPDLOCK,HOLDLOCK) JOIN dbo.tb_Fins_BillItem i WITH(UPDLOCK,HOLDLOCK) ON i.BillId=b.Id
            WHERE i.Id=@id AND b.CompanyId=@co AND b.Statusi=1 AND b.Side='AP' AND i.BusinessPaid=0;
            IF @party IS NULL OR @amount>@rest-ISNULL((SELECT SUM(oi.Amount-oi.PaidAmount) FROM dbo.tb_Pays_OrderItem oi
                JOIN dbo.tb_Pays_Order po ON po.Id=oi.PayOrderId WHERE oi.BillItemId=@id AND po.Statusi IN(1,2)),0)
                THROW 52306,N'应付余额不足或存在已付待核验',1;
            IF EXISTS(SELECT 1 FROM dbo.tb_Base_PartySetting WHERE CompanyId=@co AND PartyId=@party AND NeedStatement=1 AND IsActived=1)
                AND ISNULL((SELECT SUM(Confirmed) FROM dbo.tb_Fins_StatementItem WHERE BillItemId=@id),0)
                    <@amount+ISNULL((SELECT SUM(oi.Amount) FROM dbo.tb_Pays_OrderItem oi JOIN dbo.tb_Pays_Order po ON po.Id=oi.PayOrderId WHERE oi.BillItemId=@id AND po.Statusi<>4),0)
                THROW 52307,N'请先完成供应商对账',1;
        END
        ELSE
        BEGIN
            SET @id=NULL;
            IF NOT EXISTS(SELECT 1 FROM dbo.tb_Base_PartySetting WHERE CompanyId=@co AND PartyId=@party AND AllowPrepay=1 AND IsActived=1)
                THROW 52308,N'未允许预付',1;
        END;
        IF NOT EXISTS(SELECT 1 FROM dbo.tb_Base_PartyInfo WHERE Id=@party AND PartyType=2 AND IsActived=1)
            OR NOT EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Basc_Currency WHERE Code=@cur AND IsDeleted=0)
            THROW 52309,N'请核对供应商和币种',1;
        INSERT dbo.tb_Pays_Order(CompanyId,PartyId,Currency,Amount,PayType,RequestId,Remark,CreatorId)
            VALUES(@co,@party,@cur,@amount,@action,@request,@proof,@uid);
        SET @result=SCOPE_IDENTITY();
        INSERT dbo.tb_Pays_OrderItem(PayOrderId,OrderId,BillItemId,Amount,CreatorId) VALUES(@result,@order,@id,@amount,@uid);
    END
    ELSE IF @action IN ('Approve','Release','Pay','Advance','Return')
    BEGIN
        SET @party=NULL;
        SELECT @party=p.PartyId,@cur=p.Currency,@state=p.Statusi,@other=p.CreatorId,
          @rest=p.Amount-p.PaidAmount-p.AdvanceAmount,@item=i.Id,@order=i.OrderId,@cost=i.ServiceCostId,
          @source=i.BillItemId,@type=p.PayType FROM dbo.tb_Pays_Order p WITH(UPDLOCK,HOLDLOCK)
          JOIN dbo.tb_Pays_OrderItem i ON i.PayOrderId=p.Id WHERE p.Id=@id AND p.CompanyId=@co AND p.Statusi IN(1,2);
        IF @party IS NULL OR @rest<=0 THROW 52310,N'付款单不可用',1;
        DECLARE @reserved decimal(20,2)=ISNULL((SELECT SUM(Amount-PaidAmount-ReleasedAmount)
            FROM dbo.tb_Fund_Freeze WHERE PayOrderId=@id),0);
        IF @action='Return'
        BEGIN
            IF @reserved<>0 OR @cost IS NOT NULL OR @type='Reimburse' OR EXISTS(SELECT 1 FROM dbo.tb_Pays_Order WHERE Id=@id AND PaidAmount>0)
                THROW 52311,N'当前付款单不能直接取消',1;
            IF @type='CustomerRefund'
            BEGIN
                UPDATE r SET Applied=Applied-p.Amount FROM dbo.tb_Recs_Record r
                    JOIN dbo.tb_Pays_Order p ON p.RefundReceiptId=r.Id WHERE p.Id=@id AND r.Applied>=p.Amount;
                IF @@ROWCOUNT<>1 THROW 52311,N'退款申请不可撤销',1;
            END;
            UPDATE dbo.tb_Pays_Order SET Statusi=4,Remark=@proof WHERE Id=@id;
            SET @result=@id;
        END
        ELSE IF @action='Approve'
        BEGIN
            IF @other=@uid OR ISNULL(@amount,0)<=0 OR @amount>@rest-@reserved THROW 52312,N'制单人不能自审或可审批余额不足',1;
            IF @type='Cost' AND EXISTS(SELECT 1 FROM dbo.tb_Base_PartySetting WHERE CompanyId=@co AND PartyId=@party
                AND IsActived=1 AND NeedStatement=1 AND AllowPrepay=0) THROW 52307,N'请先完成供应商对账或确认预付权限',1;
            DECLARE @snapshot nvarchar(1000)=(SELECT Bank,AccountName,AccountNum FROM dbo.tb_Base_PartyAccount
                WHERE Id=@target AND PartyId=@party AND CompanyId=@co AND Currency=@cur AND IsActived=1 FOR JSON PATH,WITHOUT_ARRAY_WRAPPER);
            IF @snapshot IS NULL OR EXISTS(SELECT 1 FROM dbo.tb_Pays_Order WHERE Id=@id AND AccountSnapshot<>@snapshot)
                THROW 52313,N'请核对收款账户',1;
            UPDATE dbo.tb_Base_AccountFund SET FrozenAmount=FrozenAmount+@amount
                WHERE Id=@account AND CompanyId=@co AND Currency=@cur AND Statusi=1 AND IsDeleted=0 AND OpenDate<=@day
                AND (AllowMinus=1 OR CalcAmount-FrozenAmount>=@amount);
            IF @@ROWCOUNT<>1 THROW 52314,N'资金账户余额不足或不可用',1;
            INSERT dbo.tb_Fund_Freeze(CompanyId,AccountFundId,PayOrderId,RequestId,Currency,Amount,CreatorId)
                VALUES(@co,@account,@id,@request,@cur,@amount,@uid);
            SET @result=SCOPE_IDENTITY();
            UPDATE dbo.tb_Pays_Order SET Statusi=2,ApproverId=@uid,ApprovedAt=SYSUTCDATETIME(),AccountSnapshot=@snapshot WHERE Id=@id;
        END
        ELSE IF @action='Release'
        BEGIN
            SELECT @account=AccountFundId,@amount=Amount-PaidAmount-ReleasedAmount FROM dbo.tb_Fund_Freeze
                WHERE Id=@target AND PayOrderId=@id AND CreatorId=@uid AND Amount>PaidAmount+ReleasedAmount;
            IF @@ROWCOUNT<>1 THROW 52315,N'冻结记录不可释放',1;
            UPDATE dbo.tb_Fund_Freeze SET ReleasedAmount=ReleasedAmount+@amount,UpdateTime=SYSUTCDATETIME() WHERE Id=@target;
            UPDATE dbo.tb_Base_AccountFund SET FrozenAmount=FrozenAmount-@amount WHERE Id=@account;
            IF @reserved=@amount UPDATE dbo.tb_Pays_Order SET Statusi=1 WHERE Id=@id;
            SET @result=@target;
        END
        ELSE
        BEGIN
            IF ISNULL(@amount,0)<=0 OR @amount>@rest THROW 52316,N'超出应付金额',1;
            IF @action='Advance'
            BEGIN
                IF @cost IS NULL OR @amount>@rest-@reserved OR NOT EXISTS(SELECT 1 FROM dbo.tb_Base_PartyInfo p
                    JOIN LinkWinBase.dbo.tb_Auth_Employee e ON e.AuthUserId=p.SourceId AND e.CompanyId=@co AND e.EmpStatus=1 AND e.IsDeleted=0
                    WHERE p.Id=@target AND p.PartyType=3 AND p.IsActived=1 AND p.SourceId<>@uid)
                    THROW 52317,N'请核对垫付员工、费用及冻结金额',1;
                INSERT dbo.tb_Pays_Advance(CompanyId,EmployeePartyId,Amount,Currency,RequestId,BusinessDate,Evidence,CreatorId)
                    VALUES(@co,@target,@amount,@cur,@request,@day,@proof,@uid);
                SET @result=SCOPE_IDENTITY();
                INSERT dbo.tb_Pays_AdvanceItem(AdvanceId,OrderItemId,Amount,CreatorId) VALUES(@result,@item,@amount,@uid);
                INSERT dbo.tb_Pays_Order(CompanyId,PartyId,Currency,Amount,PayType,RequestId,Remark,CreatorId)
                    VALUES(@co,@target,@cur,@amount,'Reimburse',NEWID(),@proof,@uid);
                SET @pay=SCOPE_IDENTITY();
                INSERT dbo.tb_Pays_OrderItem(PayOrderId,OrderId,AdvanceId,Amount,CreatorId)
                    VALUES(@pay,@order,@result,@amount,@uid);
                UPDATE dbo.tb_Pays_Advance SET ReimburseOrderId=@pay WHERE Id=@result;
                UPDATE dbo.tb_Pays_Order SET AdvanceAmount=AdvanceAmount+@amount WHERE Id=@id;
            END
            ELSE
            BEGIN
                SELECT @account=f.AccountFundId FROM dbo.tb_Fund_Freeze f JOIN dbo.tb_Base_AccountFund a ON a.Id=f.AccountFundId
                WHERE f.Id=@target AND f.PayOrderId=@id AND f.Amount-f.PaidAmount-f.ReleasedAmount>=@amount AND a.MakerId=@uid;
                IF @@ROWCOUNT<>1 THROW 52318,N'请核对出纳、冻结记录和可执行金额',1;
                INSERT dbo.tb_Pays_Record(CompanyId,PartyId,AccountFundId,Currency,Amount,RequestId,BusinessDate,Evidence,FreezeId,CreatorId)
                    VALUES(@co,@party,@account,@cur,@amount,@request,@day,@proof,@target,@uid);
                SET @result=SCOPE_IDENTITY();
                INSERT dbo.tb_Pays_RecordItem(RecordId,OrderItemId,Amount,CreatorId) VALUES(@result,@item,@amount,@uid);
                SET @delta=-@amount;
                EXEC dbo.usp_Fund_Post @co,@account,@cur,@delta,'Payment',@result,1,@day,@proof,@uid,@amount;
                UPDATE dbo.tb_Fund_Freeze SET PaidAmount=PaidAmount+@amount,UpdateTime=SYSUTCDATETIME() WHERE Id=@target;
                UPDATE dbo.tb_Pays_Order SET PaidAmount=PaidAmount+@amount WHERE Id=@id;
                IF @type IN ('Reimburse','CustomerRefund') UPDATE dbo.tb_Pays_Record SET Applied=@amount WHERE Id=@result;
                IF @source IS NOT NULL
                BEGIN
                    UPDATE dbo.tb_Fins_BillItem SET Applied=Applied+@amount WHERE Id=@source AND Amount-Applied>=@amount;
                    IF @@ROWCOUNT<>1 THROW 52319,N'应付已占用',1;
                    INSERT dbo.tb_Fins_WriteOff(CompanyId,WriteOffType,RequestId,BusinessDate,Evidence,CreatorId)
                        VALUES(@co,2,NEWID(),@day,@proof,@uid);
                    SET @pay=SCOPE_IDENTITY();
                    INSERT dbo.tb_Fins_WriteOffItem(WriteOffId,BillItemId,SourceType,SourceId,BillCurrency,BillAmount,FundCurrency,FundAmount,Rate,CreatorId)
                        VALUES(@pay,@source,'Pay',@result,@cur,@amount,@cur,@amount,1,@uid);
                    UPDATE dbo.tb_Pays_Record SET Applied=@amount WHERE Id=@result;
                END;
            END;
            UPDATE dbo.tb_Pays_OrderItem SET PaidAmount=PaidAmount+@amount WHERE Id=@item;
            IF @amount=@rest
            BEGIN
                UPDATE dbo.tb_Pays_Order SET Statusi=3 WHERE Id=@id;
                IF @cost IS NOT NULL
                BEGIN
                    UPDATE c SET CostStatusi=3,UpdaterId=@uid,UpdaterNic=@actor,UpdateTime=SYSUTCDATETIME()
                    FROM LinkWinBzss.dbo.tb_Order_ServiceCost c JOIN dbo.tb_Pays_Order p ON p.Id=@id AND p.Amount=c.Amount AND p.Currency=c.Currency
                    JOIN dbo.tb_Base_PartyInfo v ON v.Id=p.PartyId AND v.PartyType=2 AND v.SourceId=c.SupplierId
                    WHERE c.Id=@cost AND c.OrderId=@order AND c.CostStatusi=2 AND c.IsDeleted=0 AND c.PayFeeType IN(1,3);
                    IF @@ROWCOUNT<>1 THROW 52320,N'业务费用已变更',1;
                    UPDATE LinkWinBzss.dbo.tb_Order_PaymentApply SET Statusi=3,UpdaterId=@uid,UpdaterNic=@actor,UpdateTime=SYSUTCDATETIME()
                    WHERE OrderId=@order AND ServiceCostId=@cost AND Statusi=2 AND IsDeleted=0;
                    UPDATE LinkWinBzss.dbo.tb_Order_BaseInfo SET UpdateTime=SYSUTCDATETIME() WHERE Id=@order;
                    INSERT LinkWinBzss.dbo.tb_Order_TrackingInfo(OrderId,ContainerId,EventCode,FromStatus,ToStatus,OccurredAt,
                        OperatorId,Source,RequestId,AfterJson,CreatorId,CreatorNic,CreateTime)
                    SELECT @order,IIF(ObjType=2,ObjectId,NULL),'feePaid',2,3,SYSUTCDATETIME(),@uid,'FMIS',CONVERT(nvarchar(36),@request),
                        (SELECT @cost Id,@id PayOrderId,3 CostStatusi FOR JSON PATH,WITHOUT_ARRAY_WRAPPER),@uid,@actor,SYSUTCDATETIME()
                    FROM LinkWinBzss.dbo.tb_Order_ServiceCost WHERE Id=@cost;
                END;
            END;
        END;
    END
    ELSE IF @action='Receive'
    BEGIN
        IF ISNULL(@amount,0)<=0 OR (@party IS NOT NULL AND NOT EXISTS(
            SELECT 1 FROM dbo.tb_Base_PartyInfo WHERE Id=@party AND IsActived=1 AND PartyType=1))
            THROW 52321,N'请核对客户和收款金额',1;
        SELECT @cur=Currency FROM dbo.tb_Base_AccountFund WHERE Id=@account AND CompanyId=@co AND MakerId=@uid;
        IF @@ROWCOUNT<>1 THROW 52322,N'收款账户无效',1;
        INSERT dbo.tb_Recs_Order(CompanyId,PartyId,Currency,Amount,Kind,RequestId,CreatorId)
            VALUES(@co,@party,@cur,@amount,'Customer',@request,@uid);
        SET @other=SCOPE_IDENTITY();
        INSERT dbo.tb_Recs_Record(ReceivableOrderId,AccountFundId,Amount,Currency,RequestId,BusinessDate,Evidence,CreatorId)
            VALUES(@other,@account,@amount,@cur,@request,@day,@proof,@uid);
        SET @result=SCOPE_IDENTITY();
        EXEC dbo.usp_Fund_Post @co,@account,@cur,@amount,'Receipt',@result,1,@day,@proof,@uid;
    END
    ELSE IF @action='Claim'
    BEGIN
        UPDATE o SET PartyId=@party,ClaimedBy=@uid,ClaimedAt=SYSUTCDATETIME()
        FROM dbo.tb_Recs_Order o JOIN dbo.tb_Recs_Record r ON r.ReceivableOrderId=o.Id
        WHERE r.Id=@id AND o.PartyId IS NULL AND o.CompanyId=@co AND EXISTS(
            SELECT 1 FROM dbo.tb_Base_PartyInfo WHERE Id=@party AND IsActived=1 AND PartyType=1);
        IF @@ROWCOUNT<>1 THROW 52323,N'款项已认领或客户无效',1;
        SET @result=@id;
    END
    ELSE IF @action IN ('ReceiveApply','PayApply','Offset')
    BEGIN
        IF ISNULL(@amount,0)<=0 OR ISNULL(@used,0)<=0 THROW 52324,N'请核对两端金额',1;
        SET @side=IIF(@action='PayApply','AP','AR');
        SELECT @party=b.PartyId,@cur=b.Currency FROM dbo.tb_Fins_Bill b WITH(UPDLOCK,HOLDLOCK)
            JOIN dbo.tb_Fins_BillItem i WITH(UPDLOCK,HOLDLOCK) ON b.Id=i.BillId
            WHERE i.Id=@id AND b.CompanyId=@co AND b.Side=@side AND b.Statusi=1 AND i.Amount-i.Applied>=@amount
                AND (@side='AR' OR i.BusinessPaid<=i.Applied)
                AND NOT EXISTS(SELECT 1 FROM dbo.tb_Pays_OrderItem oi JOIN dbo.tb_Pays_Order o ON o.Id=oi.PayOrderId
                    WHERE oi.BillItemId=i.Id AND o.Statusi IN(1,2));
        IF @@ROWCOUNT<>1 THROW 52325,N'往来明细余额不足或已占用',1;
        IF @action='ReceiveApply'
        BEGIN
            SET @type='Receive';
            SELECT @second=r.Currency FROM dbo.tb_Recs_Record r JOIN dbo.tb_Recs_Order o ON o.Id=r.ReceivableOrderId
                WHERE r.Id=@target AND o.CompanyId=@co AND o.PartyId=@party AND r.Amount-r.Applied>=@used;
            UPDATE dbo.tb_Recs_Record SET Applied=Applied+@used WHERE Id=@target AND @second IS NOT NULL;
        END
        ELSE IF @action='PayApply'
        BEGIN
            SET @type='Pay';
            SELECT @second=r.Currency FROM dbo.tb_Pays_Record r JOIN dbo.tb_Pays_RecordItem t ON t.RecordId=r.Id
            JOIN dbo.tb_Pays_OrderItem oi ON oi.Id=t.OrderItemId
            WHERE r.Id=@target AND r.CompanyId=@co AND r.PartyId=@party AND r.Amount-r.Applied>=@used
                AND oi.ServiceCostId IS NULL AND oi.AdvanceId IS NULL;
            UPDATE dbo.tb_Pays_Record SET Applied=Applied+@used WHERE Id=@target AND @second IS NOT NULL;
        END
        ELSE
        BEGIN
            SET @type='Offset';
            SELECT @second=b.Currency FROM dbo.tb_Fins_Bill b WITH(UPDLOCK,HOLDLOCK)
            JOIN dbo.tb_Fins_BillItem i WITH(UPDLOCK,HOLDLOCK) ON i.BillId=b.Id
            JOIN dbo.tb_Base_PartyRelation p ON p.CompanyId=b.CompanyId AND p.SupplierPartyId=b.PartyId
                AND p.CustomerPartyId=@party AND p.IsActived=1
            WHERE b.CompanyId=@co AND b.Side='AP' AND b.Statusi=1 AND i.Id=@target AND i.Amount-i.Applied>=@used
              AND i.BusinessPaid<=i.Applied AND NOT EXISTS(SELECT 1 FROM dbo.tb_Pays_OrderItem oi
                JOIN dbo.tb_Pays_Order o ON o.Id=oi.PayOrderId WHERE oi.BillItemId=i.Id AND o.Statusi IN(1,2));
            UPDATE dbo.tb_Fins_BillItem SET Applied=Applied+@used WHERE Id=@target AND @second IS NOT NULL;
        END;
        IF @second IS NULL OR (@cur=@second AND @amount<>@used) THROW 52326,N'请核对关联单位、可用金额和币种',1;
        UPDATE dbo.tb_Fins_BillItem SET Applied=Applied+@amount WHERE Id=@id;
        INSERT dbo.tb_Fins_WriteOff(CompanyId,WriteOffType,RequestId,BusinessDate,Evidence,CreatorId)
        VALUES(@co,CASE @type WHEN 'Receive' THEN 1 WHEN 'Pay' THEN 2 ELSE 3 END,@request,@day,@proof,@uid);
        SET @result=SCOPE_IDENTITY();
        INSERT dbo.tb_Fins_WriteOffItem(WriteOffId,BillItemId,SourceType,SourceId,BillCurrency,BillAmount,FundCurrency,FundAmount,Rate,CreatorId)
        VALUES(@result,@id,@type,@target,@cur,@amount,@second,@used,@used/@amount,@uid);
    END
    ELSE IF @action='Undo'
    BEGIN
        UPDATE dbo.tb_Fins_WriteOff SET ReversedAt=SYSUTCDATETIME(),ReversedBy=@uid,ReverseReason=@proof
            WHERE Id=@id AND CompanyId=@co AND ReversedAt IS NULL;
        IF @@ROWCOUNT<>1 THROW 52327,N'核销记录不可撤销',1;
        UPDATE i SET Applied=i.Applied-x.Total FROM dbo.tb_Fins_BillItem i JOIN (
            SELECT BillItemId,SUM(BillAmount) Total FROM dbo.tb_Fins_WriteOffItem WHERE WriteOffId=@id GROUP BY BillItemId
        ) x ON x.BillItemId=i.Id;
        UPDATE i SET Applied=i.Applied-x.FundAmount FROM dbo.tb_Fins_BillItem i JOIN dbo.tb_Fins_WriteOffItem x
            ON x.SourceId=i.Id WHERE x.WriteOffId=@id AND x.SourceType='Offset';
        UPDATE r SET Applied=r.Applied-x.FundAmount FROM dbo.tb_Recs_Record r JOIN dbo.tb_Fins_WriteOffItem x
            ON x.SourceId=r.Id WHERE x.WriteOffId=@id AND x.SourceType='Receive';
        UPDATE r SET Applied=r.Applied-x.FundAmount FROM dbo.tb_Pays_Record r JOIN dbo.tb_Fins_WriteOffItem x
            ON x.SourceId=r.Id WHERE x.WriteOffId=@id AND x.SourceType='Pay';
        UPDATE r SET Applied=r.Applied-x.FundAmount FROM dbo.tb_Pays_Advance r JOIN dbo.tb_Fins_WriteOffItem x
            ON x.SourceId=r.Id WHERE x.WriteOffId=@id AND x.SourceType='Advance';
        SET @result=@id;
    END
    ELSE IF @action IN ('StatementAR','StatementAP')
    BEGIN
        SET @side=RIGHT(@action,2);
        DECLARE @lines TABLE(ItemId int PRIMARY KEY,Amount decimal(20,2));
        INSERT @lines SELECT ItemId,Amount FROM OPENJSON(@data,'$.lines') WITH(ItemId int '$.id', Amount decimal(20,2) '$.amount');
        IF NOT EXISTS(SELECT 1 FROM @lines) OR EXISTS(SELECT 1 FROM @lines l LEFT JOIN dbo.tb_Fins_BillItem i WITH(UPDLOCK,HOLDLOCK) ON i.Id=l.ItemId
            LEFT JOIN dbo.tb_Fins_Bill b ON b.Id=i.BillId AND b.Side=@side AND b.CompanyId=@co AND b.Statusi=1
               AND b.PartyId=@party AND b.Currency=@cur
            WHERE b.Id IS NULL OR ISNULL(l.Amount,0)<=0 OR i.Amount<l.Amount+ISNULL(
                (SELECT SUM(Amount) FROM dbo.tb_Fins_StatementItem WHERE BillItemId=i.Id),0))
            THROW 52328,N'对账明细重复、归属不符或金额超限',1;
        INSERT dbo.tb_Fins_Statement(CompanyId,Side,PartyId,Currency,RequestId,BusinessDate,Evidence,CreatorId)
            VALUES(@co,@side,@party,@cur,@request,@day,@proof,@uid);
        SET @result=SCOPE_IDENTITY();
        INSERT dbo.tb_Fins_StatementItem(StatementId,BillItemId,Amount,CreatorId)
            SELECT @result,ItemId,Amount,@uid FROM @lines;
    END
    ELSE IF @action IN ('ReplyAR','ReplyAP')
    BEGIN
        SELECT @result=s.Id FROM dbo.tb_Fins_Statement s JOIN dbo.tb_Fins_StatementItem i ON i.StatementId=s.Id
            WHERE s.CompanyId=@co AND s.Side=RIGHT(@action,2) AND i.Id=@id AND i.Confirmed<=@amount AND @amount<=i.Amount AND s.Statusi<>3;
        IF @result IS NULL THROW 52329,N'对账反馈金额无效',1;
        UPDATE dbo.tb_Fins_StatementItem SET Confirmed=@amount,Disputed=Amount-@amount,Reason=@proof WHERE Id=@id;
        UPDATE dbo.tb_Fins_Statement SET ConfirmedBy=@uid,ConfirmedAt=SYSUTCDATETIME(),Statusi=IIF(
            EXISTS(SELECT 1 FROM dbo.tb_Fins_StatementItem WHERE StatementId=@result AND Amount>Confirmed),2,3) WHERE Id=@result;
    END
    ELSE IF @action IN ('Import','Match','Unmatch','VerifyBank')
    BEGIN
        IF NOT EXISTS(SELECT 1 FROM dbo.tb_Base_AccountFund WITH(UPDLOCK,HOLDLOCK)
            WHERE CompanyId=@co AND Id=@account AND IsDeleted=0 AND AccountType IN(1,2) AND ReconcilerId=@uid)
            THROW 52330,N'请由指定对账人操作',1;
        IF @action='Import'
        BEGIN
            DECLARE @rows nvarchar(max)=JSON_QUERY(@data,'$.bankRows'),@hashFile varchar(64);
            SET @hashFile=CONVERT(varchar(64),HASHBYTES('SHA2_256',@rows),2);
            IF @rows IS NULL OR NOT EXISTS(SELECT 1 FROM OPENJSON(@rows)) THROW 52331,N'没有可导入的银行流水',1;
            INSERT dbo.tb_Bank_ImportBatch(AccountFundId,RequestId,FileName,FileHash,CreatorId)
                VALUES(@account,@request,@proof,@hashFile,@uid);
            SET @result=SCOPE_IDENTITY();
            IF EXISTS(SELECT 1 FROM OPENJSON(@rows) WITH(ExternalId nvarchar(100) '$.externalId',Amount decimal(20,2) '$.amount',PostingDate date '$.postingDate') j
                JOIN dbo.tb_Bank_Transaction t ON t.AccountFundId=@account AND t.ExternalId=j.ExternalId
                WHERE t.Amount<>j.Amount OR t.PostingDate<>j.PostingDate) THROW 52332,N'银行交易号重复但内容不一致',1;
            INSERT dbo.tb_Bank_Transaction(BatchId,AccountFundId,ExternalId,LineIndex,BusinessDate,PostingDate,Amount,Balance,Evidence,OriginalRow,Review,CreatorId)
            SELECT @result,@account,NULLIF(TRIM(r.ExternalId),''),CONVERT(int,j.[key])+1,r.BusinessDate,r.PostingDate,r.Amount,r.Balance,
                r.Evidence,j.value,IIF(NULLIF(TRIM(r.ExternalId),'') IS NULL,1,0),@uid
            FROM OPENJSON(@rows) j CROSS APPLY OPENJSON(j.value) WITH(ExternalId nvarchar(100) '$.externalId',
                BusinessDate date '$.businessDate',PostingDate date '$.postingDate',Amount decimal(20,2) '$.amount',
                Balance decimal(20,2) '$.balance',Evidence nvarchar(250) '$.evidence') r
            WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Bank_Transaction t WHERE t.AccountFundId=@account AND t.ExternalId=TRIM(r.ExternalId));
        END
        ELSE IF @action='VerifyBank'
        BEGIN
            UPDATE dbo.tb_Bank_Transaction SET Review=0 WHERE Id=@id AND AccountFundId=@account AND Review=1;
            IF @@ROWCOUNT<>1 THROW 52333,N'流水已处理',1;
            SET @result=@id;
        END
        ELSE IF @action='Match'
        BEGIN
            DECLARE @pairs TABLE(BankId int,JournalId int,Amount decimal(20,2) NOT NULL, PRIMARY KEY(BankId,JournalId));
            INSERT @pairs SELECT BankId,JournalId,Amount FROM OPENJSON(@data,'$.lines')
                WITH(BankId int '$.id',JournalId int '$.targetId',Amount decimal(20,2) '$.amount');
            IF NOT EXISTS(SELECT 1 FROM @pairs) OR EXISTS(SELECT 1 FROM @pairs p LEFT JOIN dbo.tb_Fund_Journal j ON j.Id=p.JournalId
                LEFT JOIN dbo.tb_Bank_Transaction b ON b.Id=p.BankId
                WHERE j.Id IS NULL OR b.Id IS NULL OR j.AccountFundId<>@account OR b.AccountFundId<>@account OR b.Review=1
                    OR SIGN(j.Amount)<>SIGN(p.Amount) OR p.Amount=0)
                OR EXISTS(SELECT 1 FROM (SELECT JournalId,SUM(ABS(Amount)) Used FROM @pairs GROUP BY JournalId) p
                    JOIN dbo.tb_Fund_Journal j ON j.Id=p.JournalId WHERE ABS(j.Amount)<p.Used+ISNULL((
                    SELECT SUM(ABS(i.Amount)) FROM dbo.tb_Bank_ReconcileItem i JOIN dbo.tb_Bank_Reconcile m ON m.Id=i.ReconcileId
                    WHERE i.JournalId=p.JournalId AND m.ReversedAt IS NULL),0))
                OR EXISTS(SELECT 1 FROM (SELECT BankId,SUM(Amount) Used FROM @pairs GROUP BY BankId) p
                    JOIN dbo.tb_Bank_Transaction b ON b.Id=p.BankId WHERE SIGN(b.Amount)<>SIGN(p.Used) OR ABS(b.Amount)<ABS(p.Used)+b.Applied)
                THROW 52334,N'勾对方向、账户或可用余额不符',1;
            INSERT dbo.tb_Bank_Reconcile(AccountFundId,RequestId,Evidence,CreatorId) VALUES(@account,@request,@proof,@uid);
            SET @result=SCOPE_IDENTITY();
            INSERT dbo.tb_Bank_ReconcileItem(ReconcileId,BankId,JournalId,Amount,CreatorId)
                SELECT @result,BankId,JournalId,Amount,@uid FROM @pairs;
            UPDATE t SET Applied=Applied+p.Used FROM dbo.tb_Bank_Transaction t JOIN
                (SELECT BankId,ABS(SUM(Amount)) Used FROM @pairs GROUP BY BankId) p ON p.BankId=t.Id;
        END
        ELSE
        BEGIN
            UPDATE dbo.tb_Bank_Reconcile SET ReversedAt=SYSUTCDATETIME(),ReversedBy=@uid
                WHERE Id=@id AND AccountFundId=@account AND ReversedAt IS NULL;
            IF @@ROWCOUNT<>1 THROW 52335,N'勾对记录无效',1;
            UPDATE t SET Applied=Applied-p.Used FROM dbo.tb_Bank_Transaction t JOIN
                (SELECT BankId,ABS(SUM(Amount)) Used FROM dbo.tb_Bank_ReconcileItem WHERE ReconcileId=@id GROUP BY BankId) p ON p.BankId=t.Id;
            SET @result=@id;
        END;
        IF @action IN ('Import','VerifyBank')
            UPDATE a SET TranAmount=t.Balance,LastBankDate=t.PostingDate FROM dbo.tb_Base_AccountFund a
            CROSS APPLY(SELECT TOP(1) Balance,PostingDate FROM dbo.tb_Bank_Transaction WHERE AccountFundId=a.Id AND Review=0
                ORDER BY PostingDate DESC,BatchId DESC,LineIndex DESC) t
            WHERE a.Id=@account AND t.Balance IS NOT NULL AND (a.LastBankDate IS NULL OR a.LastBankDate<=t.PostingDate);
    END
    ELSE THROW 52399,N'操作无效',1;
    IF @result IS NULL THROW 52398,N'未生成结果',1;
    INSERT dbo.tb_Fins_Request(RequestId,CompanyId,ActionCode,ContentHash,ResultId,CreatorId)
        VALUES(@request,@co,@action,@hash,@result,@uid);
    COMMIT;
    SELECT @result;
END;
GO
