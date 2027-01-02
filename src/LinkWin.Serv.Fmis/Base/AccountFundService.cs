using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Dtos.Fmis.Base;
using LinkWin.Ent.Fmis.Base;
using LinkWin.Repo.Fmis.Base;
using Mapster;

namespace LinkWin.Serv.Fmis.Base;

public class AccountFundService(IAccountFundRepository repo, ILanguageResourceService texts) : IAccountFundService
{
    private static readonly TypeAdapterConfig Mapping = CreateMapping();

    private static TypeAdapterConfig CreateMapping()
    {
        var config = new TypeAdapterConfig();
        config.NewConfig<AccountFund, AccountFundDto>()
            .Map(x => x.OpenDate, x => CalendarDate(x.OpenDate))
            .Map(x => x.LastReconcileDate, x => CalendarDate(x.LastReconcileDate));
        config.NewConfig<AccountFundCreateDto, AccountFund>()
            .Map(x => x.OpenDate, x => Midnight(x.OpenDate));
        config.NewConfig<AccountFundUpdateDto, AccountFund>()
            .Ignore(x => x.RowVer)
            .Map(x => x.OpenDate, x => Midnight(x.OpenDate));
        return config;
    }

    private static DateOnly? CalendarDate(DateTime? date) =>
        date.HasValue ? DateOnly.FromDateTime(date.Value) : null;
    private static DateTime? Midnight(DateOnly? date) => date?.ToDateTime(TimeOnly.MinValue);

    public async Task<AccountFundDto?> GetAsync(int id, CancellationToken ct = default) =>
        (await repo.GetAsync(id, ct))?.Adapt<AccountFundDto>(Mapping);

    public async Task<PagedResult<AccountFundDto>> PageAsync(AccountFundQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q, ct);
        return new() { Total = total, Items = rows.Adapt<List<AccountFundDto>>(Mapping) };
    }

    public async Task<List<AccountFundChoiceDto>> ChoicesAsync(CancellationToken ct)
    {
        var choices = await repo.ChoicesAsync(ct);
        var names = await texts.GetListAsync(choices.Select(x => x.NameLtId).Where(id => id > 0), ct);
        foreach (var item in choices)
            if (names.TryGetValue(item.NameLtId, out var name)) item.Label = name.DisplayName;
        return choices;
    }

    public Task<int> CreateAsync(AccountFundCreateDto dto)
    {
        var row = dto.Adapt<AccountFund>(Mapping);
        row.CalcAmount = row.TranAmount = row.OpenAmount;
        return repo.InsertAsync(row);
    }

    public Task UpdateAsync(int id, AccountFundUpdateDto dto) =>
        repo.UpdateAsync(id, dto.RowVer, row => dto.Adapt(row, Mapping));

    public async Task DeleteAsync(int id, string rowVer)
    {
        if (await repo.DeleteAsync(id, rowVer) == 0) throw new BusinessException(MessageKeys.RecordDeleted, ApiCodes.NotFound);
    }
}
