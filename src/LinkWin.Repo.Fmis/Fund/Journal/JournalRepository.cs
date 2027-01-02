using LinkWin.Core.Dtos;
using LinkWin.Dtos.Fmis.Common;
using LinkWin.Repository;
using LinkWin.Repository.Localization;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repo.Fmis.Fund;

public sealed class JournalRepository([FromKeyedServices(DbKeys.Fmis)] IFreeSql db, ICurrentUser user) : IJournalRepository
{
    private const string Access = "(@uid IN (a.MakerId,a.ApproverId,a.ReconcilerId) OR EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Auth_User WHERE Id=@uid AND IsAdmin=1 AND IsDeleted=0 AND IsActived=1))";

    public Task<List<FinanceEntry>> ChoicesAsync(CancellationToken ct) =>
        db.Ado.QueryAsync<FinanceEntry>($"""
            SELECT a.Id,a.ShortName Account,a.Currency,'account' Kind,0 NameLtId FROM dbo.tb_Base_AccountFund a
              WHERE a.Statusi=1 AND a.IsDeleted=0 AND {Access}
            UNION ALL SELECT Id,NameLtCn,'',IIF(Direction=1,'income','expense'),NameLtId FROM dbo.tb_Base_FundItem WHERE IsActived=1
            """, new {uid=user.UserId},ct);

    public async Task<PagedResult<FinanceEntry>> PageAsync(string kind, int page, int size, string? keyword, CancellationToken ct)
    {
        var (table,extra) = kind switch
        {
            "Journal" => ("Journal","r.SourceType Kind,r.BalanceAfter Balance"),
            "Inventory" => ("Inventory","r.BookAmount Balance"),
            "Other" => ("Other","(SELECT NameLtId FROM dbo.tb_Base_FundItem WHERE Id=r.FundItemId) NameLtId"),
            "Transfer" => ("Transfer","(SELECT ShortName FROM dbo.tb_Base_AccountFund WHERE Id=r.TargetId) Target"),
            "Exchange" => ("Exchange","(SELECT CONCAT(ShortName,' ',r.TargetAmount,' ',r.TargetCurrency) FROM dbo.tb_Base_AccountFund WHERE Id=r.TargetId) Target"),
            _ => throw new ArgumentOutOfRangeException(nameof(kind))
        };
        var matchItem = kind == "Other"
            ? $" OR r.FundItemId IN (SELECT Id FROM dbo.tb_Base_FundItem WHERE {DataNameStore.Fmis.Matches()})"
            : "";
        var from = $"""
            FROM dbo.tb_Fund_{table} r JOIN dbo.tb_Base_AccountFund a ON a.Id=r.AccountFundId
            WHERE {Access} AND (@kw='' OR CHARINDEX(@kw,CONCAT(a.ShortName,' ',r.Currency,' ',r.Evidence))>0{matchItem})
            """;
        var args = new {uid=user.UserId, kw=keyword?.Trim()??"", size, skip=(page-1)*size};
        return new()
        {
            Total = Convert.ToInt64(await db.Ado.ExecuteScalarAsync("SELECT COUNT_BIG(*) "+from,args,ct)),
            Items = await db.Ado.QueryAsync<FinanceEntry>($"""
                SELECT r.Id,a.ShortName Account,r.Currency,r.Amount,CONVERT(char(10),r.BusinessDate,23) BusinessDate,r.Evidence,{extra}
                {from} ORDER BY r.Id DESC OFFSET @skip ROWS FETCH NEXT @size ROWS ONLY
                """,args,ct)
        };
    }

    public async Task<int> ExecuteAsync(string kind, FinanceCommand command)
    {
        var result = await db.Ado.ExecuteScalarAsync("""
            BEGIN TRY
                EXEC dbo.usp_Fund_Execute @request,@kind,@account,@target,@item,@amount,@received,@day,@proof,@uid;
            END TRY
            BEGIN CATCH
                IF XACT_STATE()<>0 ROLLBACK;
                IF ERROR_NUMBER() BETWEEN 52101 AND 52110 SELECT -ERROR_NUMBER();
                ELSE THROW;
            END CATCH
            """, new {request=command.RequestId,kind,account=command.AccountId,target=command.TargetId,
                item=command.ItemId,command.Amount,command.Received,day=command.BusinessDate.ToDateTime(TimeOnly.MinValue),
                proof=command.Evidence.Trim(),uid=user.UserId});
        return result is int id && id>0 ? id : throw new BusinessException(FinanceMessages.Error(-Convert.ToInt32(result)));
    }
}
