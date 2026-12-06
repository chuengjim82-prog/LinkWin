using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Base.Abstractions;

namespace LinkWin.Repo.Bzss.Base;

public partial interface ICountryRepository : IRepository
{
    Task<Country?> GetAsync(long id);
    Task<(long total, List<Country> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertAsync(Country entity);
    Task<int> UpdateAsync(Country entity);
    Task<int> SoftDeleteAsync(long id);
}
