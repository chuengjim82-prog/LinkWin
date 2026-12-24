using LinkWin.Ent.Bzss.FinsCg;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsCg;

public partial interface IBjItemRepository : IRepository
{
    Task<BjItem?> GetAsync(int id, CancellationToken ct = default);
    Task<bool> HasItemsAsync(int quoteId);
    Task<(long total, List<BjItem> items)> PageAsync(int page, int size, string? keyword, int? cgBjInfoId = null, CancellationToken ct = default);
    Task<List<BjItem>> InsertBatchAsync(List<BjItem> rows);
    Task<bool> AllowsFeeAsync(int kindId, int typeId, int productId, int feeId);
    Task<int> InsertAsync(BjItem entity);
    Task<int> UpdateAsync(BjItem entity, BjItem? before = null);
    Task<int> SoftDeleteAsync(int id);
}
