using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial interface IServTypeRepository : IRepository
{
    Task<ServType?> GetAsync(long id);
    Task<(long total, List<ServType> items)> PageAsync(int page, int size, string? keyword, long? kindId);
    Task<long> InsertAsync(ServType entity);
    Task<int> UpdateAsync(ServType entity);
    Task<int> SoftDeleteAsync(long id);
}
