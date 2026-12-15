using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServicesRepository : IRepository
{
    Task<List<Services>> ActivePartsAsync(long productId);
    Task<int> CountAvailableAsync(long kindId, long[] ids);
    Task<bool> HasConflictAsync(Services row);
    Task<Services?> GetAsync(long id);
    Task<(long total, List<Services> items)> PageAsync(int page, int size, string? keyword, long? itemId, long? nameId);
    Task<long> InsertAsync(Services entity);
    Task<int> UpdateAsync(Services entity, Services? before = null);
    Task<int> SoftDeleteAsync(long id);
}
