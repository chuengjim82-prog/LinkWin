using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Service.Localization;
using LinkWin.Dtos.Fmis.Common;
using LinkWin.Repo.Fmis.Base;

namespace LinkWin.Serv.Fmis.Base;

public sealed class FinanceDataService(IFinanceDataRepository repo, ILanguageResourceService texts) : IFinanceDataService
{
    public async Task<PagedResult<FinanceDataRow>> PageAsync(FinanceDataKind kind, int page, int size, string? keyword, CancellationToken ct)
    {
        var result = await repo.PageAsync(kind, Math.Clamp(page, 1, 10000000), Math.Clamp(size, 1, 200), keyword?.Trim(), ct);
        if (kind == FinanceDataKind.FundItem)
        {
            var names = await texts.GetListAsync(result.Items.Select(r=>r.NameLtId),ct);
            foreach (var item in result.Items)
            {
                item.DisplayName = item.Code;
                if (!names.TryGetValue(item.NameLtId,out var value)) continue;
                item.DisplayName = value.DisplayName;
                item.Names = value.Values.ToDictionary(x=>x.Key,x=>(string?)x.Value);
            }
        }
        return result;
    }

    public Task<List<FinanceDataRow>> ChoicesAsync(FinanceDataKind kind, CancellationToken ct) => repo.ChoicesAsync(kind, ct);

    public Task SyncAsync() => repo.SyncAsync();

    public Task<int> SaveAsync(FinanceDataKind kind, FinanceDataRow row)
    {
        static bool Filled(params string?[] values) => values.All(s => !string.IsNullOrWhiteSpace(s));
        static bool Currency(string? value) => value is { Length: 3 } && value.All(char.IsAsciiLetterUpper);
        var valid = kind switch
        {
            FinanceDataKind.Company => Currency(row.BaseCurrency) && row.OpenDate.HasValue,
            FinanceDataKind.PartySetting => row.PartyId > 0 && Currency(row.Currency) &&
                row.Terms is >= 1 and <= 4 && row.CreditDays is >= 0 and <= 3650,
            FinanceDataKind.PartyAccount => row.PartyId > 0 && Currency(row.Currency) &&
                Filled(row.AccountName, row.AccountNum, row.Bank),
            FinanceDataKind.PartyRelation => row.CustomerPartyId > 0 && row.SupplierPartyId > 0 &&
                row.CustomerPartyId != row.SupplierPartyId,
            FinanceDataKind.FundItem => Filled(row.Code) && row.Names.Values.All(x=>x is null || x.Length<=250) && row.Direction is 1 or 2,
            FinanceDataKind.ExchangeRate => Currency(row.Currency) && Currency(row.TargetCurrency) &&
                row.Currency != row.TargetCurrency && row.RateDate.HasValue && row.Rate is > 0 and < 10000000000m &&
                decimal.Round(row.Rate, 10) == row.Rate,
            _ => false
        };
        if (!valid || (kind != FinanceDataKind.FundItem && row.CompanyId <= 0) ||
            (row.Id != 0 && row.RowVer is not { Length: 8 }))
            throw new BusinessException(new BackendMessage("Base.FinanceData", "Invalid", "请核对财务资料必填项、日期及金额"));
        return kind==FinanceDataKind.FundItem ? SaveItemAsync(row) : repo.SaveAsync(kind, row);
    }

    private async Task<int> SaveItemAsync(FinanceDataRow row)
    {
        var name = await DataNameChange.PrepareAsync(texts,row.Names);
        return await texts.InTransactionAsync(async session =>
        {
            var area = await repo.LockNameAsync(row,session.Transaction);
            if (row.Id == 0) row.NameLtId = await name.ReserveAsync(session,area,row.Code);
            var id = await repo.SaveItemAsync(row,name.Chinese,session.Transaction);
            await name.SaveAsync(session,area,id,row.NameLtId,row.Code,0);
            return id;
        });
    }
}
