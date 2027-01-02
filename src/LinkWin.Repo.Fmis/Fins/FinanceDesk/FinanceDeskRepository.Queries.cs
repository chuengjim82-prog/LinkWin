namespace LinkWin.Repo.Fmis.Fins;

public sealed partial class FinanceDeskRepository
{
    // 查询和投影来自固定的页面清单，金额按字符串输出以保留完整精度。
    private static (string Sql, string Columns) Report(string page) => page switch
    {
        "Payable" => ("""
            SELECT i.Id,b.CompanyId,b.PartyName party,o.OrderNo,JSON_VALUE(i.Snapshot,'$.fee') fee,b.Currency,i.Amount,i.Amount-i.Applied balance,b.DueDate
            FROM dbo.tb_Fins_Bill b JOIN dbo.tb_Fins_BillItem i ON i.BillId=b.Id LEFT JOIN LinkWinBzss.dbo.tb_Order_BaseInfo o ON o.Id=b.OrderId WHERE b.Statusi=1 AND b.Side='AP'
            """, "c.NameLc company,r.[party] AS [party],r.[orderNo] AS [orderNo],r.[fee] AS [fee],r.[currency] AS [currency],CONVERT(varchar(50),r.[amount]) [amount],CONVERT(varchar(50),r.[balance]) [balance],r.[dueDate] AS [dueDate]"),
        "SupplierStatement" => ("""
            SELECT i.Id,s.CompanyId,p.Name party,s.Id statementId,i.BillItemId,s.Currency,i.Amount,i.Confirmed,i.Disputed,COALESCE(i.Reason,s.Evidence) evidence
            FROM dbo.tb_Fins_Statement s JOIN dbo.tb_Fins_StatementItem i ON i.StatementId=s.Id JOIN dbo.tb_Base_PartyInfo p ON p.Id=s.PartyId WHERE s.Side='AP'
            """, "c.NameLc company,r.[party] AS [party],r.[statementId] AS [statementId],r.[billItemId] AS [billItemId],r.[currency] AS [currency],CONVERT(varchar(50),r.[amount]) [amount],CONVERT(varchar(50),r.[confirmed]) [confirmed],CONVERT(varchar(50),r.[disputed]) [disputed],r.[evidence] AS [evidence]"),
        "Payment" => ("""
            SELECT o.Id,o.CompanyId,p.Name party,o.PayType kind,o.Currency,o.Amount,o.PaidAmount+o.AdvanceAmount paid,ISNULL(f.frozen,0) frozen,f.freezeIds,
            CASE o.Statusi WHEN 1 THEN 'Pending' WHEN 2 THEN 'Reserved' WHEN 3 THEN 'Complete' ELSE 'Cancelled' END status,o.Remark evidence
            FROM dbo.tb_Pays_Order o JOIN dbo.tb_Base_PartyInfo p ON p.Id=o.PartyId
            OUTER APPLY(SELECT SUM(Amount-PaidAmount-ReleasedAmount) frozen,STRING_AGG(CONCAT(Id,' / ',Amount-PaidAmount-ReleasedAmount),', ') freezeIds FROM dbo.tb_Fund_Freeze WHERE PayOrderId=o.Id AND Amount>PaidAmount+ReleasedAmount) f
            """, "c.NameLc company,r.[party] AS [party],r.[kind] AS [kind],r.[currency] AS [currency],CONVERT(varchar(50),r.[amount]) [amount],CONVERT(varchar(50),r.[paid]) [paid],CONVERT(varchar(50),r.[frozen]) [frozen],r.[freezeIds] AS [freezeIds],r.[status] AS [status],r.[evidence] AS [evidence]"),
        "PayWriteOff" => ("""
            SELECT i.Id,w.CompanyId,w.Id allocationId,i.SourceType kind,i.BillItemId,i.SourceId,i.BillCurrency currency,i.BillAmount amount,i.FundCurrency targetCurrency,i.FundAmount received,IIF(w.ReversedAt IS NULL,'Active','Reversed') status
            FROM dbo.tb_Fins_WriteOff w JOIN dbo.tb_Fins_WriteOffItem i ON i.WriteOffId=w.Id WHERE w.WriteOffType IN(2,3)
            """, "r.[allocationId] AS [allocationId],c.NameLc company,r.[kind] AS [kind],r.[billItemId] AS [billItemId],r.[sourceId] AS [sourceId],r.[currency] AS [currency],CONVERT(varchar(50),r.[amount]) [amount],r.[targetCurrency] AS [targetCurrency],CONVERT(varchar(50),r.[received]) [received],r.[status] AS [status]"),
        "SupplierLedger" => ("""
            SELECT b.Id,b.CompanyId,b.PartyName party,b.PostingDate businessDate,b.Side kind,b.Currency,b.Amount,b.Amount-SUM(i.Applied) balance,CONCAT('#',b.OrderId) evidence
            FROM dbo.tb_Fins_Bill b JOIN dbo.tb_Fins_BillItem i ON i.BillId=b.Id WHERE b.Statusi=1 AND b.Side='AP' GROUP BY b.Id,b.CompanyId,b.PartyName,b.PostingDate,b.Side,b.Currency,b.Amount,b.OrderId
            UNION ALL SELECT -r.Id,o.CompanyId,p.Name,r.BusinessDate,'Payment',r.Currency,-r.Amount,r.Amount-r.Applied,r.Evidence FROM dbo.tb_Pays_Record r JOIN dbo.tb_Pays_Order o ON o.Id=(SELECT f.PayOrderId FROM dbo.tb_Fund_Freeze f WHERE f.Id=r.FreezeId) JOIN dbo.tb_Base_PartyInfo p ON p.Id=o.PartyId WHERE p.PartyType=2
            UNION ALL SELECT 2147483648+r.Id,o.CompanyId,p.Name,r.BusinessDate,o.Kind,r.Currency,r.Amount,0,r.Evidence FROM dbo.tb_Recs_Record r JOIN dbo.tb_Recs_Order o ON o.Id=r.ReceivableOrderId JOIN dbo.tb_Base_PartyInfo p ON p.Id=o.PartyId WHERE o.Kind='SupplierRefund'
            """, "IIF(r.Id>2147483648,r.Id-2147483648,ABS(r.Id)) refId,c.NameLc company,r.[party] AS [party],r.[businessDate] AS [businessDate],r.[kind] AS [kind],r.[currency] AS [currency],CONVERT(varchar(50),r.[amount]) [amount],CONVERT(varchar(50),r.[balance]) [balance],r.[evidence] AS [evidence]"),
        "EmployeeAdvance" => ("""
            SELECT a.Id,a.CompanyId,p.Name party,a.Currency,a.Amount,a.BusinessDate,a.ReimburseOrderId reimbursement,o.PaidAmount paid,a.Evidence
            FROM dbo.tb_Pays_Advance a JOIN dbo.tb_Base_PartyInfo p ON p.Id=a.EmployeePartyId JOIN dbo.tb_Pays_Order o ON o.Id=a.ReimburseOrderId
            """, "c.NameLc company,r.[party] AS [party],r.[currency] AS [currency],CONVERT(varchar(50),r.[amount]) [amount],r.[businessDate] AS [businessDate],r.[reimbursement] AS [reimbursement],CONVERT(varchar(50),r.[paid]) [paid],r.[evidence] AS [evidence]"),
        "Receivable" => ("""
            SELECT i.Id,b.CompanyId,b.PartyName party,o.OrderNo,JSON_VALUE(i.Snapshot,'$.fee') fee,b.Currency,i.Amount,i.Amount-i.Applied balance,b.DueDate
            FROM dbo.tb_Fins_Bill b JOIN dbo.tb_Fins_BillItem i ON i.BillId=b.Id LEFT JOIN LinkWinBzss.dbo.tb_Order_BaseInfo o ON o.Id=b.OrderId WHERE b.Statusi=1 AND b.Side='AR'
            """, "c.NameLc company,r.[party] AS [party],r.[orderNo] AS [orderNo],r.[fee] AS [fee],r.[currency] AS [currency],CONVERT(varchar(50),r.[amount]) [amount],CONVERT(varchar(50),r.[balance]) [balance],r.[dueDate] AS [dueDate]"),
        "CustomerStatement" => ("""
            SELECT i.Id,s.CompanyId,p.Name party,s.Id statementId,i.BillItemId,s.Currency,i.Amount,i.Confirmed,i.Disputed,COALESCE(i.Reason,s.Evidence) evidence
            FROM dbo.tb_Fins_Statement s JOIN dbo.tb_Fins_StatementItem i ON i.StatementId=s.Id JOIN dbo.tb_Base_PartyInfo p ON p.Id=s.PartyId WHERE s.Side='AR'
            """, "c.NameLc company,r.[party] AS [party],r.[statementId] AS [statementId],r.[billItemId] AS [billItemId],r.[currency] AS [currency],CONVERT(varchar(50),r.[amount]) [amount],CONVERT(varchar(50),r.[confirmed]) [confirmed],CONVERT(varchar(50),r.[disputed]) [disputed],r.[evidence] AS [evidence]"),
        "Receipt" => ("""
            SELECT r.Id,o.CompanyId,p.Name party,r.BusinessDate,a.ShortName account,r.Currency,r.Amount,r.Amount-r.Applied balance,r.Evidence
            FROM dbo.tb_Recs_Record r JOIN dbo.tb_Recs_Order o ON o.Id=r.ReceivableOrderId JOIN dbo.tb_Base_AccountFund a ON a.Id=r.AccountFundId LEFT JOIN dbo.tb_Base_PartyInfo p ON p.Id=o.PartyId
            """, "c.NameLc company,r.[party] AS [party],r.[businessDate] AS [businessDate],r.[account] AS [account],r.[currency] AS [currency],CONVERT(varchar(50),r.[amount]) [amount],CONVERT(varchar(50),r.[balance]) [balance],r.[evidence] AS [evidence]"),
        "RecWriteOff" => ("""
            SELECT i.Id,w.CompanyId,w.Id allocationId,i.SourceType kind,i.BillItemId,i.SourceId,i.BillCurrency currency,i.BillAmount amount,i.FundCurrency targetCurrency,i.FundAmount received,IIF(w.ReversedAt IS NULL,'Active','Reversed') status
            FROM dbo.tb_Fins_WriteOff w JOIN dbo.tb_Fins_WriteOffItem i ON i.WriteOffId=w.Id WHERE w.WriteOffType IN(1,3)
            """, "r.[allocationId] AS [allocationId],c.NameLc company,r.[kind] AS [kind],r.[billItemId] AS [billItemId],r.[sourceId] AS [sourceId],r.[currency] AS [currency],CONVERT(varchar(50),r.[amount]) [amount],r.[targetCurrency] AS [targetCurrency],CONVERT(varchar(50),r.[received]) [received],r.[status] AS [status]"),
        "CustomerLedger" => ("""
            SELECT b.Id,b.CompanyId,b.PartyName party,b.PostingDate businessDate,b.Side kind,b.Currency,b.Amount,b.Amount-SUM(i.Applied) balance,CONCAT('#',b.OrderId) evidence
            FROM dbo.tb_Fins_Bill b JOIN dbo.tb_Fins_BillItem i ON i.BillId=b.Id WHERE b.Statusi=1 AND b.Side='AR' GROUP BY b.Id,b.CompanyId,b.PartyName,b.PostingDate,b.Side,b.Currency,b.Amount,b.OrderId
            UNION ALL SELECT -r.Id,o.CompanyId,p.Name,r.BusinessDate,'Receipt',r.Currency,-r.Amount,r.Amount-r.Applied,r.Evidence FROM dbo.tb_Recs_Record r JOIN dbo.tb_Recs_Order o ON o.Id=r.ReceivableOrderId JOIN dbo.tb_Base_PartyInfo p ON p.Id=o.PartyId WHERE p.PartyType=1
            UNION ALL SELECT 2147483648+r.Id,r.CompanyId,p.Name,r.BusinessDate,o.PayType,r.Currency,r.Amount,0,r.Evidence FROM dbo.tb_Pays_Record r JOIN dbo.tb_Fund_Freeze f ON f.Id=r.FreezeId JOIN dbo.tb_Pays_Order o ON o.Id=f.PayOrderId JOIN dbo.tb_Base_PartyInfo p ON p.Id=o.PartyId WHERE o.PayType='CustomerRefund'
            """, "IIF(r.Id>2147483648,r.Id-2147483648,ABS(r.Id)) refId,c.NameLc company,r.[party] AS [party],r.[businessDate] AS [businessDate],r.[kind] AS [kind],r.[currency] AS [currency],CONVERT(varchar(50),r.[amount]) [amount],CONVERT(varchar(50),r.[balance]) [balance],r.[evidence] AS [evidence]"),
        "Transaction" => ("""
            SELECT t.Id,a.CompanyId,a.ShortName account,t.BusinessDate,t.ExternalId,a.Currency,t.Amount,t.Balance,ABS(t.Amount)-t.Applied unmatched,IIF(t.Review=1,'Review','Active') review,t.Evidence
            FROM dbo.tb_Bank_Transaction t JOIN dbo.tb_Base_AccountFund a ON a.Id=t.AccountFundId WHERE a.ReconcilerId=@uid OR @admin=1
            """, "c.NameLc company,r.[account] AS [account],r.[businessDate] AS [businessDate],r.[externalId] AS [externalId],r.[currency] AS [currency],CONVERT(varchar(50),r.[amount]) [amount],CONVERT(varchar(50),r.[balance]) [balance],CONVERT(varchar(50),r.[unmatched]) [unmatched],r.[review] AS [review],r.[evidence] AS [evidence]"),
        "Reconcile" => ("""
            SELECT i.Id,a.CompanyId,m.Id matchId,a.ShortName account,i.BankId,i.JournalId,a.Currency,i.Amount,IIF(m.ReversedAt IS NULL,'Active','Reversed') status,m.Evidence
            FROM dbo.tb_Bank_Reconcile m JOIN dbo.tb_Bank_ReconcileItem i ON i.ReconcileId=m.Id JOIN dbo.tb_Base_AccountFund a ON a.Id=m.AccountFundId WHERE a.ReconcilerId=@uid OR @admin=1
            """, "r.[matchId] AS [matchId],c.NameLc company,r.[account] AS [account],r.[bankId] AS [bankId],r.[journalId] AS [journalId],r.[currency] AS [currency],CONVERT(varchar(50),r.[amount]) [amount],r.[status] AS [status],r.[evidence] AS [evidence]"),
        "Adjustment" => ("""
            SELECT a.Id,a.CompanyId,a.ShortName account,a.Currency,a.CalcAmount balance,a.TranAmount bankBalance,a.TranAmount-a.CalcAmount difference,
            ISNULL(j.openAmount,0) internalOpen,ISNULL(t.openAmount,0) externalOpen
            FROM dbo.tb_Base_AccountFund a
            OUTER APPLY(SELECT SUM(x.Amount-ISNULL(m.used,0)) openAmount FROM dbo.tb_Fund_Journal x
                OUTER APPLY(SELECT SUM(i.Amount) used FROM dbo.tb_Bank_ReconcileItem i JOIN dbo.tb_Bank_Reconcile h ON h.Id=i.ReconcileId AND h.ReversedAt IS NULL WHERE i.JournalId=x.Id) m
                WHERE x.AccountFundId=a.Id) j
            OUTER APPLY(SELECT SUM(Amount-SIGN(Amount)*Applied) openAmount FROM dbo.tb_Bank_Transaction WHERE AccountFundId=a.Id AND Review=0) t
            WHERE a.IsDeleted=0 AND a.AccountType IN (1,2) AND (a.ReconcilerId=@uid OR @admin=1)
            """, "c.NameLc company,r.[account] AS [account],r.[currency] AS [currency],CONVERT(varchar(50),r.[balance]) [balance],CONVERT(varchar(50),r.[bankBalance]) [bankBalance],CONVERT(varchar(50),r.[difference]) [difference],CONVERT(varchar(50),r.[internalOpen]) [internalOpen],CONVERT(varchar(50),r.[externalOpen]) [externalOpen]"),
        "ArBalance" => ("""
            SELECT MIN(i.Id) Id,b.CompanyId,MAX(b.PartyName) party,b.Currency,SUM(i.Amount) amount,SUM(i.Applied) applied,SUM(i.Amount-i.Applied) balance
            FROM dbo.tb_Fins_Bill b JOIN dbo.tb_Fins_BillItem i ON i.BillId=b.Id WHERE b.Statusi=1 AND b.Side='AR' GROUP BY b.CompanyId,b.PartyId,b.Currency
            """, "c.NameLc company,r.[party] AS [party],r.[currency] AS [currency],CONVERT(varchar(50),r.[amount]) [amount],CONVERT(varchar(50),r.[applied]) [applied],CONVERT(varchar(50),r.[balance]) [balance]"),
        "ApBalance" => ("""
            SELECT MIN(i.Id) Id,b.CompanyId,MAX(b.PartyName) party,b.Currency,SUM(i.Amount) amount,SUM(i.Applied) applied,SUM(i.Amount-i.Applied) balance
            FROM dbo.tb_Fins_Bill b JOIN dbo.tb_Fins_BillItem i ON i.BillId=b.Id WHERE b.Statusi=1 AND b.Side='AP' GROUP BY b.CompanyId,b.PartyId,b.Currency
            """, "c.NameLc company,r.[party] AS [party],r.[currency] AS [currency],CONVERT(varchar(50),r.[amount]) [amount],CONVERT(varchar(50),r.[applied]) [applied],CONVERT(varchar(50),r.[balance]) [balance]"),
        "ArAge" => ("""
            SELECT b.Id,b.CompanyId,b.PartyName party,b.Currency,b.DueDate,IIF(b.DueDate<@today,DATEDIFF(day,b.DueDate,@today),0) overdue,SUM(i.Amount-i.Applied) balance
            FROM dbo.tb_Fins_Bill b JOIN dbo.tb_Fins_BillItem i ON i.BillId=b.Id WHERE b.Statusi=1 AND b.Side='AR' GROUP BY b.Id,b.CompanyId,b.PartyName,b.Currency,b.DueDate HAVING SUM(i.Amount-i.Applied)<>0
            """, "c.NameLc company,r.[party] AS [party],r.[currency] AS [currency],r.[dueDate] AS [dueDate],r.[overdue] AS [overdue],CONVERT(varchar(50),r.[balance]) [balance]"),
        "ApAge" => ("""
            SELECT b.Id,b.CompanyId,b.PartyName party,b.Currency,b.DueDate,IIF(b.DueDate<@today,DATEDIFF(day,b.DueDate,@today),0) overdue,SUM(i.Amount-i.Applied) balance
            FROM dbo.tb_Fins_Bill b JOIN dbo.tb_Fins_BillItem i ON i.BillId=b.Id WHERE b.Statusi=1 AND b.Side='AP' GROUP BY b.Id,b.CompanyId,b.PartyName,b.Currency,b.DueDate HAVING SUM(i.Amount-i.Applied)<>0
            """, "c.NameLc company,r.[party] AS [party],r.[currency] AS [currency],r.[dueDate] AS [dueDate],r.[overdue] AS [overdue],CONVERT(varchar(50),r.[balance]) [balance]"),
        "CashFlow" => ("""
            SELECT MIN(Id) Id,CompanyId,Currency,SourceType kind,SUM(IIF(Amount>0,Amount,0)) income,SUM(IIF(Amount<0,-Amount,0)) expense,SUM(Amount) balance
            FROM dbo.tb_Fund_Journal WHERE SourceType NOT IN ('Transfer','Exchange') GROUP BY CompanyId,Currency,SourceType
            """, "c.NameLc company,r.[currency] AS [currency],r.[kind] AS [kind],CONVERT(varchar(50),r.[income]) [income],CONVERT(varchar(50),r.[expense]) [expense],CONVERT(varchar(50),r.[balance]) [balance]"),
        "Daily" => ("""
            SELECT MAX(j.Id) Id,j.CompanyId,a.ShortName account,j.BusinessDate,j.Currency,SUM(IIF(j.Amount>0,j.Amount,0)) income,SUM(IIF(j.Amount<0,-j.Amount,0)) expense,
            MAX(a.OpenAmount)+SUM(SUM(j.Amount)) OVER(PARTITION BY j.AccountFundId ORDER BY j.BusinessDate) balance
            FROM dbo.tb_Fund_Journal j JOIN dbo.tb_Base_AccountFund a ON a.Id=j.AccountFundId GROUP BY j.CompanyId,j.AccountFundId,a.ShortName,j.BusinessDate,j.Currency
            """, "c.NameLc company,r.[account] AS [account],r.[businessDate] AS [businessDate],r.[currency] AS [currency],CONVERT(varchar(50),r.[income]) [income],CONVERT(varchar(50),r.[expense]) [expense],CONVERT(varchar(50),r.[balance]) [balance]"),
        "Margin" => ("""
            SELECT MIN(b.Id) Id,b.CompanyId,o.OrderNo,b.Currency,SUM(IIF(b.Side='AR',b.Amount,0)) revenue,SUM(IIF(b.Side='AP',b.Amount,0)) costs,
            CASE WHEN COUNT(DISTINCT b.Side)=2 THEN SUM(IIF(b.Side='AR',b.Amount,-b.Amount)) END margin
            FROM dbo.tb_Fins_Bill b JOIN LinkWinBzss.dbo.tb_Order_BaseInfo o ON o.Id=b.OrderId WHERE b.Statusi=1 GROUP BY b.CompanyId,o.OrderNo,b.OrderId,b.Currency
            """, "c.NameLc company,r.[orderNo] AS [orderNo],r.[currency] AS [currency],CONVERT(varchar(50),r.[revenue]) [revenue],CONVERT(varchar(50),r.[costs]) [costs],CONVERT(varchar(50),r.[margin]) [margin]"),
        "Outlay" => ("""
            SELECT i.Id,p.CompanyId,o.OrderNo,cust.NameCn party,d.businessDate,p.Currency,i.PaidAmount amount,ISNULL(r.used,0) recovered,i.PaidAmount-ISNULL(r.used,0) balance
            FROM dbo.tb_Pays_OrderItem i JOIN dbo.tb_Pays_Order p ON p.Id=i.PayOrderId
            JOIN LinkWinBzss.dbo.tb_Order_ServiceCost sc ON sc.Id=i.ServiceCostId AND sc.PayFeeType=1
            JOIN LinkWinBzss.dbo.tb_Order_BaseInfo o ON o.Id=i.OrderId JOIN LinkWinBzss.dbo.tb_Base_Customer cust ON cust.Id=o.CustomerId
            OUTER APPLY(SELECT MIN(dt) businessDate FROM (SELECT r.BusinessDate dt FROM dbo.tb_Pays_RecordItem t JOIN dbo.tb_Pays_Record r ON r.Id=t.RecordId WHERE t.OrderItemId=i.Id
            UNION ALL SELECT r.BusinessDate FROM dbo.tb_Pays_AdvanceItem t JOIN dbo.tb_Pays_Advance r ON r.Id=t.AdvanceId WHERE t.OrderItemId=i.Id) dates) d
            OUTER APPLY(SELECT SUM(x.Applied) used FROM dbo.tb_Fins_Bill b JOIN dbo.tb_Fins_BillItem x ON x.BillId=b.Id WHERE x.ServiceCostId=i.ServiceCostId AND b.Side='AR' AND b.Statusi=1 AND b.Currency=p.Currency AND b.CompanyId=p.CompanyId) r WHERE i.PaidAmount>0
            """, "c.NameLc company,r.[orderNo] AS [orderNo],r.[party] AS [party],r.[businessDate] AS [businessDate],r.[currency] AS [currency],CONVERT(varchar(50),r.[amount]) [amount],CONVERT(varchar(50),r.[recovered]) [recovered],CONVERT(varchar(50),r.[balance]) [balance]"),
        "Desk" => ("""
            SELECT e.Id,e.CompanyId,e.OrderNo,e.Status,n.Note,n.CreatorNic,n.CreateTime
            FROM dbo.vw_Fins_Exception e OUTER APPLY (
                SELECT TOP (1) f.Note,f.CreatorNic,f.CreateTime FROM dbo.tb_Fins_FollowUp f
                WHERE f.OrderId=e.Id AND (f.CompanyId=e.CompanyId OR (e.CompanyId IS NULL AND f.CompanyId IS NULL))
                AND f.Reason=e.Status ORDER BY f.Id DESC
            ) n
            """, FollowUpColumns),
        "DeskHistory" => ("""
            SELECT Id,CompanyId,OrderNo,Reason AS Status,Note,CreatorNic,CreateTime FROM dbo.tb_Fins_FollowUp
            """, FollowUpColumns),
        _ => throw new ArgumentOutOfRangeException(nameof(page))
    };

    private const string FollowUpColumns = """
        r.OrderNo AS orderNo,c.NameLc AS company,r.Status AS [status],r.Note AS note,
        r.CreatorNic AS handledBy,CONVERT(varchar(23),r.CreateTime,126)+'Z' AS handledAt
        """;
}
