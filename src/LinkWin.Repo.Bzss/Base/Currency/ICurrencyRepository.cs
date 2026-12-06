using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Base.Abstractions;

namespace LinkWin.Repo.Bzss.Base;

public partial interface ICurrencyRepository : IRepository
{
    Task<Currency?> GetAsync(long id);
    Task<(long total, List<Currency> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertAsync(Currency entity);
    Task<int> UpdateAsync(Currency entity);
    Task<int> SoftDeleteAsync(long id);
}
