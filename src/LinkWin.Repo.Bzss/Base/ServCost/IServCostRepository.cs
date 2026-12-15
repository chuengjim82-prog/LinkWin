using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServCostRepository : IRepository
{
    Task<ServCost?> GetAsync(long id);
    Task<(long total, List<ServCost> items)> PageAsync(int page, int size, string? keyword, long? servTypeId);
    Task<long> InsertAsync(ServCost entity);
    Task<int> UpdateAsync(ServCost entity, ServCost? before = null);
    Task<int> SoftDeleteAsync(long id);
}
