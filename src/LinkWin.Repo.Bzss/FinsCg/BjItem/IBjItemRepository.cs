using LinkWin.Ent.Bzss.FinsCg;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsCg;

public partial interface IBjItemRepository : IRepository
{
    Task<BjItem?> GetAsync(long id, CancellationToken ct = default);
    Task<bool> HasItemsAsync(long quoteId);
    Task<(long total, List<BjItem> items)> PageAsync(int page, int size, string? keyword, long? cgBjInfoId = null, CancellationToken ct = default);
    Task<long> InsertAsync(BjItem entity);
    Task<int> UpdateAsync(BjItem entity, BjItem? before = null);
    Task<int> SoftDeleteAsync(long id);
}
