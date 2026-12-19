using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface IAppsUserRepository : IRepository
{
    Task<AppsUser?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<AppsUser> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<int> InsertAsync(AppsUser entity);
    Task<int> UpdateAsync(AppsUser entity, AppsUser? before = null);
    Task<int> SoftDeleteAsync(int id);
}
