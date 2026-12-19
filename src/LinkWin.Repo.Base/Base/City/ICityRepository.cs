using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial interface ICityRepository : IRepository
{
    Task<City?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<City> items)> PageAsync(int page, int size, string? keyword, int? countryId = null, CancellationToken ct = default);
    Task<int> InsertAsync(City entity);
    Task<int> UpdateAsync(City entity, City? before = null);
    Task<int> SoftDeleteAsync(int id);
}
