using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Abstractions;

namespace LinkWin.Repo.Base.Auth;

public partial interface IAppsInfoRepository : IRepository
{
    Task<AppsInfo?> GetAsync(long id);
    Task<(long total, List<AppsInfo> items)> PageAsync(int page, int size, string? keyword, bool all = false);
    Task<long> InsertAsync(AppsInfo entity);
    Task<int> UpdateAsync(AppsInfo entity);
    Task<int> SoftDeleteAsync(long id);
}
