using FreeSql;
using LinkWin.Ent.Base.Auth;

namespace LinkWin.Repo.Base.Auth;

public partial class CrudMenuRepository
{
    public Task<List<CrudMenu>> ListAllAsync()
        => Repo.Select.Where(x => !x.IsDeleted).OrderBy(x => x.SortIndex).ToListAsync();

    public Task<List<CrudMenu>> ListByAppAsync(long appsId, CancellationToken ct = default)
        => Repo.Select.Where(x => x.IsDeleted == false && x.AppsId == appsId).OrderBy(x => x.SortIndex).ToListAsync(ct);
}
