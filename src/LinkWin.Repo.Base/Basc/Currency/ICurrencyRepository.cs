using LinkWin.Ent.Base.Basc;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Base.Basc;

public partial interface ICurrencyRepository : IDataNameRepository<Currency>
{
    Task<List<string>> FindCodesAsync(string[] codes);
    Task<Currency?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Currency> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
}
