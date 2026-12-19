using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial interface ICountryRepository : IRepository
{
    Task<Country?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Country> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<int> InsertAsync(Country entity);
    Task<int> UpdateAsync(Country entity, Country? before = null);
    Task<int> SoftDeleteAsync(int id);
}
