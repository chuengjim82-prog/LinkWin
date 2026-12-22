using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class AppsMenuRepository : RepositoryBase<AppsMenu, int>, IAppsMenuRepository
{
    public AppsMenuRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<AppsMenu?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<int> InsertAsync(AppsMenu entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(AppsMenu entity, AppsMenu? before = null) => UpdateEntityAsync(entity, before);
    public Task<int> SoftDeleteAsync(int id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<AppsMenu> items)> PageAsync(int page, int size, string? keyword, bool all = false, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => (x.MenuCode != null && x.MenuCode.StartsWith(kw)) || (x.MenuName != null && x.MenuName.Contains(kw)) || (x.MenuType != null && x.MenuType.Contains(kw)) || (x.IconName != null && x.IconName.Contains(kw)) || (x.RoutePath != null && x.RoutePath.Contains(kw)) || (x.Redirect != null && x.Redirect.Contains(kw)) || (x.Remark != null && x.Remark.Contains(kw)));
        }
        if (all)
        {
            var allItems = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).ToListAsync(ct);
            return (allItems.Count, allItems);
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
