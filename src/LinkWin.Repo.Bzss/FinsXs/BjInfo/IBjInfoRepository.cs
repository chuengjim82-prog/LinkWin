using LinkWin.Ent.Bzss.FinsXs;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsXs;

public partial interface IBjInfoRepository : IRepository
{
    Task<BjInfo?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<BjInfo> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<long> InsertAsync(BjInfo entity);
    Task<int> UpdateAsync(BjInfo entity, BjInfo? before = null);
    Task<int> SoftDeleteAsync(long id);
}
