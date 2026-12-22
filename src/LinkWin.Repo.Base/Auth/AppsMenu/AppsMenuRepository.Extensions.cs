using FreeSql;
using LinkWin.Ent.Base.Auth;

namespace LinkWin.Repo.Base.Auth;

public partial class AppsMenuRepository
{
    public Task<List<AppsMenu>> ListAllAsync()
        => Repo.Select.Where(x => !x.IsDeleted).OrderBy(x => x.SortIndex).ToListAsync();

    public Task<List<AppsMenu>> ListByAppAsync(int appsId, CancellationToken ct = default)
        => Repo.Select.Where(x => x.IsDeleted == false && x.AppsId == appsId).OrderBy(x => x.SortIndex).ToListAsync(ct);
}
