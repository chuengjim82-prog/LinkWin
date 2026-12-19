using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial class Serv2TypeViewRepository : RepositoryBase<Serv2TypeView, int>, IServ2TypeViewRepository
{
    public Serv2TypeViewRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Serv2TypeView?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    public async Task<(long total, List<Serv2TypeView> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where($"""
                (CHARINDEX(@kw,Remark)>0
                 OR CHARINDEX(@kw,Code)=1 OR {DataNameStore.Bzss.Matches()}
                 OR CHARINDEX(@kw,ServKindCode)=1 OR {DataNameStore.Bzss.Matches(nameof(Serv2TypeView.ServKindNameLtId))})
                """, new { kw });
        }
        var total = await select.CountAsync(ct);
        var items = await select
            .OrderBy(x => x.ServKindIndex)
            .OrderBy(x => x.SortIndex)
            .OrderBy(x => x.Id)
            .Page(page, size)
            .ToListAsync(ct);
        return (total, items);
    }
}
