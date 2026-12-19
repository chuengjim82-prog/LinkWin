using LinkWin.Ent.Bzss.FinsCg;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsCg;

public partial interface IBjTplInfoRepository : IRepository
{
    Task<BjTplInfo?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<BjTplInfo> items)> PageAsync(int page, int size, string? keyword, BjTemplateFilter filter, CancellationToken ct = default);
    Task<long> InsertAsync(BjTplInfo entity);
    Task<int> UpdateAsync(BjTplInfo entity, BjTplInfo? before = null);
    Task<int> SoftDeleteAsync(long id);
}

public sealed record BjTemplateFilter(string[] Codes, string? Name, long? KindId, long? ServTypeId, bool? Active,
    string? Creator, string? Remark, DateTime? From, DateTime? Before);
