using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Abstractions;

namespace LinkWin.Repo.Base.Auth;

public partial interface IAppsUserRepository : IRepository
{
    Task<AppsUser?> GetAsync(long id);
    Task<(long total, List<AppsUser> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertAsync(AppsUser entity);
    Task<int> UpdateAsync(AppsUser entity);
    Task<int> SoftDeleteAsync(long id);
}
