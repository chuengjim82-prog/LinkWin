using LinkWin.Ent.Bzss.FinsCg;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsCg;

public partial interface IBjTplItemRepository : IRepository
{
    Task<BjTplItem?> GetAsync(long id);
    Task<bool> HasItemsAsync(long templateId);
    Task<(long total, List<BjTplItem> items)> PageAsync(int page, int size, string? keyword, long? cgBjTplId = null);
    Task<long> InsertAsync(BjTplItem entity);
    Task<int> UpdateAsync(BjTplItem entity, BjTplItem? before = null);
    Task<int> SoftDeleteAsync(long id);
}
