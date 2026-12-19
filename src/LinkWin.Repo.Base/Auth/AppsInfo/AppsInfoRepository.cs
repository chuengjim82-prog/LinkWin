using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class AppsInfoRepository : RepositoryBase<AppsInfo, int>, IAppsInfoRepository
{
    public AppsInfoRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<AppsInfo?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public async Task<AppsInfo?> GetByCodeAsync(string appsCode, CancellationToken ct = default)
    {
        AppsInfo? app = await Repo.Select.Where(x => !x.IsDeleted && x.AppsCode == appsCode).FirstAsync(ct);
        return app;
    }
    public Task<int> InsertAsync(AppsInfo entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(AppsInfo entity, AppsInfo? before = null) => UpdateEntityAsync(entity, before);
    public Task<int> SoftDeleteAsync(int id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<AppsInfo> items)> PageAsync(int page, int size, string? keyword, bool all = false, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => (x.AppsCode != null && x.AppsCode.StartsWith(kw)) || (x.AppsName != null && x.AppsName.Contains(kw)) ||
                (x.WebUrl != null && x.WebUrl.Contains(kw)) || (x.Remark != null && x.Remark.Contains(kw)));
        }
        if (all)
        {
            var allItems = await select.OrderBy(x => x.SortIndex ?? 0).OrderBy(x => x.Id).ToListAsync(ct);
            return (allItems.Count, allItems);
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex ?? 0).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
