using LinkWin.Ent.Bzss.FinsXs;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsXs;

public partial interface IBjTplItemRepository : IRepository
{
    Task<BjTplItem?> GetAsync(int id, CancellationToken ct = default);
    Task<bool> HasItemsAsync(int templateId);
    Task<(long total, List<BjTplItem> items)> PageAsync(int page, int size, string? keyword, int? xsBjTplId = null, CancellationToken ct = default);
    Task<int> InsertAsync(BjTplItem entity);
    Task<int> UpdateAsync(BjTplItem entity, BjTplItem? before = null);
    Task<int> SoftDeleteAsync(int id);
}
