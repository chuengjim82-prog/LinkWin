using LinkWin.Ent.Bzss.FinsXs;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsXs;

public partial interface IBjItemRepository : IRepository
{
    Task<BjItem?> GetAsync(int id, CancellationToken ct = default);
    Task<bool> HasItemsAsync(int quoteId);
    Task<(long total, List<BjItem> items)> PageAsync(int page, int size, string? keyword, int? xsBjInfoId = null, CancellationToken ct = default);
    Task<List<BjItem>> InsertBatchAsync(List<BjItem> rows);
    Task<bool> AllowsFeeAsync(int kindId, int typeId, int productId, int feeId);
    Task<int> InsertAsync(BjItem entity);
    Task<int> UpdateAsync(BjItem entity, BjItem? before = null);
    Task<int> SoftDeleteAsync(int id);
}
