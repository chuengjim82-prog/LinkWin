using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial interface IServKindRepository : IRepository
{
    Task<ServKind?> GetAsync(long id);
    Task<(long total, List<ServKind> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertAsync(ServKind entity);
    Task<int> UpdateAsync(ServKind entity);
    Task<int> SoftDeleteAsync(long id);
}
