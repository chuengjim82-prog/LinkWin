using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServicesRepository : IRepository
{
    Task<List<Services>> ActivePartsAsync(int productId, CancellationToken ct = default);
    Task<int> CountAvailableAsync(int kindId, int[] ids, CancellationToken ct = default);
    Task<bool> HasConflictAsync(Services row);
    Task<Services?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Services> items)> PageAsync(int page, int size, string? keyword, int? itemId, int? nameId, CancellationToken ct = default);
    Task<int> InsertAsync(Services entity);
    Task<int> UpdateAsync(Services entity, Services? before = null);
    Task<int> SoftDeleteAsync(int id);
}
