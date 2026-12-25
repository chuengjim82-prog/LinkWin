using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial interface ICurrencyRepository : IRepository, IReferenceRepository<Currency>
{
    Task<List<string>> FindCodesAsync(string[] codes);
    Task<Currency?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Currency> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
}
