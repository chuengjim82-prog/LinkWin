using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial interface IServAttnRepository : IRepository
{
    Task<ServAttn?> GetAsync(long id);
    Task<(long total, List<ServAttn> items)> PageAsync(int page, int size, string? keyword, long? servTypeId);
    Task<long> InsertAsync(ServAttn entity);
    Task<int> UpdateAsync(ServAttn entity);
    Task<int> SoftDeleteAsync(long id);
}
