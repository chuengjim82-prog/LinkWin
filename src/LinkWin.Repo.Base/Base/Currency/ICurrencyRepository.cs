using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial interface ICurrencyRepository : IRepository
{
    Task<Currency?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Currency> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<int> InsertAsync(Currency entity);
    Task<int> UpdateAsync(Currency entity, Currency? before = null);
    Task<int> SoftDeleteAsync(int id);
}
