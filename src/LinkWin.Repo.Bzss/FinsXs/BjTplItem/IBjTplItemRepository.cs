using LinkWin.Ent.Bzss.FinsXs;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsXs;

public partial interface IBjTplItemRepository : IRepository
{
    Task<BjTplItem?> GetAsync(long id, CancellationToken ct = default);
    Task<bool> HasItemsAsync(long templateId);
    Task<(long total, List<BjTplItem> items)> PageAsync(int page, int size, string? keyword, long? xsBjTplId = null, CancellationToken ct = default);
    Task<long> InsertAsync(BjTplItem entity);
    Task<int> UpdateAsync(BjTplItem entity, BjTplItem? before = null);
    Task<int> SoftDeleteAsync(long id);
}
