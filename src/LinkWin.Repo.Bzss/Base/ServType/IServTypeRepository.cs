using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServTypeRepository : IRepository
{
    Task<ServType?> GetAsync(long id);
    Task<(long total, List<ServType> items)> PageAsync(int page, int size, string? keyword, long? kindId);
    Task<long> InsertAsync(ServType entity);
    Task<int> UpdateAsync(ServType entity, ServType? before = null);
    Task<int> SoftDeleteAsync(long id);
}
