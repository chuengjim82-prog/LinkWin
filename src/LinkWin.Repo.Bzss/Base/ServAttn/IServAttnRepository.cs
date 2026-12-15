using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServAttnRepository : IRepository
{
    Task<ServAttn?> GetAsync(long id);
    Task<(long total, List<ServAttn> items)> PageAsync(int page, int size, string? keyword, long? servTypeId);
    Task<long> InsertAsync(ServAttn entity);
    Task<int> UpdateAsync(ServAttn entity, ServAttn? before = null);
    Task<int> SoftDeleteAsync(long id);
}
