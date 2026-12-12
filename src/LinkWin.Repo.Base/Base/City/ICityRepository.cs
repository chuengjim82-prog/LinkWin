using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial interface ICityRepository : IRepository
{
    Task<City?> GetAsync(long id);
    Task<(long total, List<City> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertAsync(City entity);
    Task<int> UpdateAsync(City entity);
    Task<int> SoftDeleteAsync(long id);
}
