using LinkWin.Ent.Bzss.FinsCg;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsCg;

public partial interface IBjInfoRepository : IRepository
{
    Task<BjInfo?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<BjInfo> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<int> InsertAsync(BjInfo entity);
    Task<int> UpdateAsync(BjInfo entity, BjInfo? before = null);
    Task<int> SoftDeleteAsync(int id);
}
