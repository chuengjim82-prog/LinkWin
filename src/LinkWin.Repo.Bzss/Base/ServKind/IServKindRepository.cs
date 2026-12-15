using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServKindRepository : IRepository
{
    Task<ServKind?> GetAsync(long id);
    Task<(long total, List<ServKind> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertAsync(ServKind entity);
    Task<int> UpdateAsync(ServKind entity, ServKind? before = null);
    Task<int> SoftDeleteAsync(long id);
}
