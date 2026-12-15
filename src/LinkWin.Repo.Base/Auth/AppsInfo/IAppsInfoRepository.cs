using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface IAppsInfoRepository : IRepository
{
    Task<AppsInfo?> GetAsync(long id);
    Task<AppsInfo?> GetByCodeAsync(string appsCode);
    Task<(long total, List<AppsInfo> items)> PageAsync(int page, int size, string? keyword, bool all = false);
    Task<long> InsertAsync(AppsInfo entity);
    Task<int> UpdateAsync(AppsInfo entity, AppsInfo? before = null);
    Task<int> SoftDeleteAsync(long id);
}
