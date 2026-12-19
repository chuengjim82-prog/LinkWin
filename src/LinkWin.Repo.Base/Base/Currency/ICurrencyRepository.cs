using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial interface ICurrencyRepository : IRepository
{
    Task<Currency?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<Currency> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<long> InsertAsync(Currency entity);
    Task<int> UpdateAsync(Currency entity, Currency? before = null);
    Task<int> SoftDeleteAsync(long id);
}
