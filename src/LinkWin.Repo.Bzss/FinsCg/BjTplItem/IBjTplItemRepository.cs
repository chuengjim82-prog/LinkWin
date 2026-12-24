using LinkWin.Ent.Bzss.FinsCg;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsCg;

public partial interface IBjTplItemRepository : IRepository
{
    Task<BjTplItem?> GetAsync(int id, CancellationToken ct = default);
    Task<bool> HasItemsAsync(int templateId);
    Task<(long total, List<BjTplItem> items)> PageAsync(int page, int size, string? keyword, int? cgBjTplId = null, CancellationToken ct = default);
    Task<List<BjTplItem>> InsertBatchAsync(List<BjTplItem> rows);
    Task<bool> AllowsFeeAsync(int kindId, int typeId, int productId, int feeId);
    Task<int> InsertAsync(BjTplItem entity);
    Task<int> UpdateAsync(BjTplItem entity, BjTplItem? before = null);
    Task<int> SoftDeleteAsync(int id);
}
