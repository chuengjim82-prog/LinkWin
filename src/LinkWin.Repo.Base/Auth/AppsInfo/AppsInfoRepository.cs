using LinkWin.Core.Dtos;
using LinkWin.Repository.Localization;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class AppsInfoRepository : DataNameRepository<AppsInfo>, IAppsInfoRepository
{
    public AppsInfoRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser, DataNameStore.Public, "Auth.AppsInfo", "应用") { }

    public Task<AppsInfo?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public async Task<AppsInfo?> GetByCodeAsync(string appsCode, CancellationToken ct = default)
    {
        AppsInfo? app = await Repo.Select.Where(x => !x.IsDeleted && x.AppsCode == appsCode).FirstAsync(ct);
        return app;
    }

    public async Task<(long total, List<AppsInfo> items)> PageAsync(int page, int size, string? keyword, bool all = false, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where("(CHARINDEX(@kw,AppsCode)=1 OR CHARINDEX(@kw,WebUrl)>0 OR CHARINDEX(@kw,Remark)>0 OR "
                + DataNameStore.Public.Matches() + ")", new { kw });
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
