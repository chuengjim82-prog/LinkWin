using LinkWin.Ent.Base.Auth;

namespace LinkWin.Repo.Base.Auth;

public partial interface IAppsMenuRepository
{
    Task<List<AppsMenu>> ListAllAsync();
    Task<List<AppsMenu>> ListByAppAsync(int appsId, CancellationToken ct = default);
}
