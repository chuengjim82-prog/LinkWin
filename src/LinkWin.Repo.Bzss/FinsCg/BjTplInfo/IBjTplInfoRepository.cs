using LinkWin.Ent.Bzss.FinsCg;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsCg;

public partial interface IBjTplInfoRepository : IRepository
{
    Task<BjTplInfo?> GetAsync(long id);
    Task<(long total, List<BjTplInfo> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertAsync(BjTplInfo entity);
    Task<int> UpdateAsync(BjTplInfo entity, BjTplInfo? before = null);
    Task<int> SoftDeleteAsync(long id);
}
