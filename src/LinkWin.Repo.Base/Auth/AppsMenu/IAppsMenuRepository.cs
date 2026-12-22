using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface IAppsMenuRepository : IRepository
{
    Task<AppsMenu?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<AppsMenu> items)> PageAsync(int page, int size, string? keyword, bool all = false, CancellationToken ct = default);
    Task<int> InsertAsync(AppsMenu entity);
    Task<int> UpdateAsync(AppsMenu entity, AppsMenu? before = null);
    Task<int> SoftDeleteAsync(int id);
}
