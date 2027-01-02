using LinkWin.Core.Dtos;
using LinkWin.Dtos.Fmis.Common;
using LinkWin.Repo.Fmis.Fund;

namespace LinkWin.Serv.Fmis.Fund;

public sealed class JournalService(IJournalRepository repo, LinkWin.Core.Localization.ILanguageResourceService texts) : IJournalService
{
    public async Task<PagedResult<FinanceEntry>> PageAsync(string kind, int page, int size, string? keyword, CancellationToken ct)
    {
        var result = await repo.PageAsync(kind,Math.Clamp(page,1,10000000),Math.Clamp(size,1,200),keyword,ct);
        if (kind=="Other") await ResolveAsync(result.Items,false,ct);
        return result;
    }

    public async Task<List<FinanceEntry>> ChoicesAsync(CancellationToken ct)
    {
        var items=await repo.ChoicesAsync(ct);
        await ResolveAsync(items,true,ct);
        return items;
    }

    private async Task ResolveAsync(List<FinanceEntry> items,bool choice,CancellationToken ct)
    {
        var names=await texts.GetDisplayTextsAsync(items.Where(x=>x.NameLtId>0).Select(x=>x.NameLtId),ct);
        foreach (var row in items)
            if (names.TryGetValue(row.NameLtId,out var value))
            {
                if (choice) row.Account=value;
                else row.Target=value;
            }
    }

    public Task<int> ExecuteAsync(string kind, FinanceCommand command)
    {
        static bool Money(decimal value) => value>=0 && value<1000000000000000000m && decimal.Round(value,2)==value;
        if (command.RequestId==Guid.Empty || command.BusinessDate==default || command.AccountId<=0 ||
            !Money(command.Amount) || !Money(command.Received) || (kind!="Inventory" && command.Amount==0) ||
            (kind=="Other" ? command.ItemId<=0 : command.ItemId!=0) ||
            (kind is "Transfer" or "Exchange" ? command.TargetId<=0 : command.TargetId!=0) ||
            (kind=="Exchange" ? command.Received<=0 : command.Received!=0) ||
            string.IsNullOrWhiteSpace(command.Evidence))
            throw new BusinessException(new BackendMessage("Base.FinanceData","Invalid","请核对财务资料必填项、日期及金额"));
        return repo.ExecuteAsync(kind,command);
    }
}
