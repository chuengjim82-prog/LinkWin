-- 业务过渡期仅已明确绑定公司的订单启用。调用方持有订单事务。
IF DB_NAME()<>'LinkWinFmis' THROW 52200,N'请连接 LinkWinFmis',1;
GO
CREATE OR ALTER PROCEDURE dbo.usp_Fins_ImportOrder @order int,@uid int,@event varchar(12),@side char(2)=NULL,@reason nvarchar(500)=NULL
AS
BEGIN
    SET NOCOUNT ON;
    IF @@TRANCOUNT=0 THROW 52201,N'需要业务事务',1;
    DECLARE @co int,@rev int,@state int;
    SELECT @co=CompanyId FROM dbo.tb_Fins_OrderCompany WITH(UPDLOCK,HOLDLOCK) WHERE OrderId=@order;
    IF @co IS NULL RETURN;
    IF @event='feePaid' THROW 52209,N'已接管订单只能通过财务确认付款',1;
    IF NOT EXISTS(SELECT 1 FROM dbo.tb_Fins_Company WHERE CompanyId=@co AND IsActived=1)
        THROW 52202,N'公司财务设置不可用',1;
    IF @event='cost'
    BEGIN
        DECLARE @pending TABLE(CostId int PRIMARY KEY,PartyId int, Currency varchar(3), Amount decimal(20,2),RequestId uniqueidentifier);
        INSERT @pending
        SELECT c.Id,p.Id,c.Currency,c.Amount,NEWID()
        FROM LinkWinBzss.dbo.tb_Order_ServiceCost c
        JOIN dbo.tb_Base_PartyInfo p ON p.PartyType=2 AND p.SourceId=c.SupplierId AND p.IsActived=1
        WHERE c.OrderId=@order AND c.PayFeeType IN (1,3) AND c.CostStatusi=2 AND c.IsDeleted=0 AND c.Amount>0
          AND NOT EXISTS(SELECT 1 FROM dbo.tb_Pays_OrderItem WHERE ServiceCostId=c.Id);
        INSERT dbo.tb_Pays_Order(CompanyId,PartyId,Currency,Amount,PayType,RequestId,Remark,CreatorId)
        SELECT @co,PartyId,Currency,Amount,'Cost',RequestId,CONCAT('ServiceCost #',CostId),@uid FROM @pending;
        INSERT dbo.tb_Pays_OrderItem(PayOrderId,OrderId,ServiceCostId,Amount,CreatorId)
        SELECT o.Id,@order,p.CostId,p.Amount,@uid FROM @pending p JOIN dbo.tb_Pays_Order o ON o.RequestId=p.RequestId;
        IF EXISTS(SELECT 1 FROM LinkWinBzss.dbo.tb_Order_ServiceCost c WHERE c.OrderId=@order
            AND c.PayFeeType IN (1,3) AND c.CostStatusi=2 AND c.IsDeleted=0 AND NOT EXISTS(
            SELECT 1 FROM dbo.tb_Pays_OrderItem WHERE ServiceCostId=c.Id))
            THROW 52203,N'请同步有效供应商后重试',1;
        RETURN;
    END;
    SELECT TOP(1) @rev=Id,@state=Statusi FROM LinkWinBzss.dbo.tb_Finis_Confirmation WITH(UPDLOCK,HOLDLOCK)
        WHERE OrderId=@order AND Side=@side ORDER BY Id DESC;
    IF ISNULL(@state,0)<>3 RETURN;
    IF @event='reopen'
    BEGIN
        IF EXISTS(SELECT 1 FROM dbo.tb_Fins_Bill b WITH(UPDLOCK,HOLDLOCK)
            JOIN dbo.tb_Fins_BillItem i WITH(UPDLOCK,HOLDLOCK) ON i.BillId=b.Id
            WHERE b.ConfirmationId=@rev AND b.Statusi=1 AND (i.Applied<>0
            OR EXISTS(SELECT 1 FROM dbo.tb_Fins_StatementItem WHERE BillItemId=i.Id)
            OR EXISTS(SELECT 1 FROM dbo.tb_Pays_OrderItem WHERE BillItemId=i.Id)))
            THROW 52204,N'本方向存在核销、对账或付款占用，不能反确认',1;
        UPDATE dbo.tb_Fins_Bill SET Statusi=2,ReversedAt=SYSUTCDATETIME(),ReversedBy=@uid,Reason=@reason
            WHERE ConfirmationId=@rev AND Statusi=1;
        RETURN;
    END;
    IF EXISTS(SELECT 1 FROM dbo.tb_Fins_Bill WHERE OrderId=@order AND Side=@side AND Statusi=1 AND ConfirmationId<>@rev)
        THROW 52205,N'存在未冲销的旧确认版本',1;
    DECLARE @new TABLE(Id int,SourceId int);
    INSERT dbo.tb_Fins_Bill(CompanyId,Side,OrderId,PartyId,PartyName,Currency,Amount,BusinessPaid,
        ConfirmationId,ConfirmBillId,PostingDate,DueDate,CreatorId)
    OUTPUT inserted.Id,inserted.ConfirmBillId INTO @new
    SELECT @co,@side,@order,p.Id,p.Name,b.Currency,b.Amount,b.Paid,@rev,b.Id,CONVERT(date,h.CreateTime),
        DATEADD(day,ISNULL(s.CreditDays,0),CONVERT(date,h.CreateTime)),@uid
    FROM LinkWinBzss.dbo.tb_Finis_ConfirmBill b JOIN LinkWinBzss.dbo.tb_Finis_Confirmation h ON h.Id=b.ConfirmationId
    JOIN dbo.tb_Base_PartyInfo p ON p.SourceId=b.PartyId AND p.PartyType=IIF(@side='AR',1,2) AND p.IsActived=1
    LEFT JOIN dbo.tb_Base_PartySetting s ON s.CompanyId=@co AND s.PartyId=p.Id AND s.IsActived=1
    WHERE b.ConfirmationId=@rev AND NOT EXISTS(SELECT 1 FROM dbo.tb_Fins_Bill WHERE ConfirmBillId=b.Id)
        AND EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Basc_Currency WHERE Code=b.Currency AND IsDeleted=0);
    IF EXISTS(SELECT 1 FROM LinkWinBzss.dbo.tb_Finis_ConfirmBill b WHERE b.ConfirmationId=@rev
        AND NOT EXISTS(SELECT 1 FROM dbo.tb_Fins_Bill WHERE ConfirmBillId=b.Id AND Statusi=1))
        THROW 52206,N'缺少有效往来方或币种',1;
    INSERT dbo.tb_Fins_BillItem(BillId,LineIndex,SourceKey,ServiceCostId,FeeItemId,Amount,BusinessPaid,Snapshot,CreatorId)
    SELECT x.Id,CONVERT(int,j.[key])+1,JSON_VALUE(j.value,'$.key'),JSON_VALUE(j.value,'$.costId'),
        JSON_VALUE(j.value,'$.feeId'),JSON_VALUE(j.value,'$.amount'),JSON_VALUE(j.value,'$.paid'),j.value,@uid
    FROM @new x JOIN LinkWinBzss.dbo.tb_Finis_ConfirmBill b ON b.Id=x.SourceId CROSS APPLY OPENJSON(b.LinesJson) j
    WHERE JSON_VALUE(j.value,'$.partyId')=b.PartyId AND JSON_VALUE(j.value,'$.currency')=b.Currency;
    IF EXISTS(SELECT 1 FROM @new x JOIN dbo.tb_Fins_Bill b ON b.Id=x.Id
        OUTER APPLY(SELECT SUM(Amount) total,SUM(BusinessPaid) paid FROM dbo.tb_Fins_BillItem WHERE BillId=x.Id) s
        WHERE s.total IS NULL OR b.Amount<>s.total OR b.BusinessPaid<>s.paid)
        THROW 52207,N'来源明细与金额不符',1;
    IF @side='AP'
    BEGIN
        -- 付款和员工垫付分开分配。仅完整匹配来源时认领，未匹配的 BusinessPaid 继续冻结。
        DECLARE @matches TABLE(ItemId int,Kind varchar(20),SourceId int,Amount decimal(20,2),Cur varchar(3));
        INSERT @matches
        SELECT i.Id,v.Kind,v.Id,v.Amount,b.Currency FROM @new n JOIN dbo.tb_Fins_Bill b ON b.Id=n.Id
        JOIN dbo.tb_Fins_BillItem i ON i.BillId=b.Id
        JOIN dbo.tb_Pays_OrderItem oi ON oi.OrderId=@order AND oi.ServiceCostId=i.ServiceCostId
        JOIN dbo.tb_Pays_Order o ON o.Id=oi.PayOrderId AND o.PartyId=b.PartyId AND o.Currency=b.Currency AND o.CompanyId=@co
        CROSS APPLY(
            SELECT 'Pay' Kind,r.Id,t.Amount FROM dbo.tb_Pays_RecordItem t JOIN dbo.tb_Pays_Record r ON r.Id=t.RecordId
                WHERE t.OrderItemId=oi.Id AND r.Applied=0
            UNION ALL SELECT 'Advance',a.Id,t.Amount FROM dbo.tb_Pays_AdvanceItem t JOIN dbo.tb_Pays_Advance a ON a.Id=t.AdvanceId
                WHERE t.OrderItemId=oi.Id AND a.Applied=0
        ) v WHERE o.Statusi=3 AND i.BusinessPaid=o.Amount AND i.Amount>=o.Amount;
        IF EXISTS(SELECT 1 FROM @matches GROUP BY Kind,SourceId HAVING COUNT(*)>1)
            THROW 52208,N'同一付款存在多笔候选费用',1;
        IF EXISTS(SELECT 1 FROM @matches)
        BEGIN
            INSERT dbo.tb_Fins_WriteOff(CompanyId,WriteOffType,RequestId,BusinessDate,Evidence,CreatorId)
            VALUES(@co,2,NEWID(),CONVERT(date,SYSUTCDATETIME()),CONCAT('AP #',@rev),@uid);
            DECLARE @w int=SCOPE_IDENTITY();
            INSERT dbo.tb_Fins_WriteOffItem(WriteOffId,BillItemId,SourceType,SourceId,BillCurrency,BillAmount,FundCurrency,FundAmount,Rate,CreatorId)
                SELECT @w,ItemId,Kind,SourceId,Cur,Amount,Cur,Amount,1,@uid FROM @matches;
            UPDATE i SET Applied=m.Total FROM dbo.tb_Fins_BillItem i JOIN
                (SELECT ItemId,SUM(Amount) Total FROM @matches GROUP BY ItemId) m ON m.ItemId=i.Id;
            UPDATE r SET Applied=m.Amount FROM dbo.tb_Pays_Record r JOIN @matches m ON m.SourceId=r.Id AND m.Kind='Pay';
            UPDATE r SET Applied=m.Amount FROM dbo.tb_Pays_Advance r JOIN @matches m ON m.SourceId=r.Id AND m.Kind='Advance';
        END;
    END;
END;
GO
