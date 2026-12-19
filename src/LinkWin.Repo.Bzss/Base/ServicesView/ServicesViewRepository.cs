using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial class ServicesViewRepository : RepositoryBase<ServicesView, int>, IServicesViewRepository
{
    public ServicesViewRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<ServicesView?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    public async Task<(long total, List<ServicesView> items)> PageAsync(int page, int size, string? keyword, int? itemId, int? nameId, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (itemId.HasValue) select = select.Where(x => x.ServItemId == itemId.Value);
        if (nameId.HasValue) select = select.Where(x => x.ServNameId == nameId.Value);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where($"""
                (CHARINDEX(@kw,Remark)>0
                 OR CHARINDEX(@kw,ServItemCode)=1 OR {DataNameStore.Bzss.Matches(nameof(ServicesView.ServItemNameLtId))}
                 OR CHARINDEX(@kw,ServNameCode)=1 OR {DataNameStore.Bzss.Matches(nameof(ServicesView.ServNameNameLtId))})
                """, new { kw });
        }
        var total = await select.CountAsync(ct);
        var items = await select
            .OrderBy(x => x.ServNameIndex)
            .OrderBy(x => x.ServNameId)
            .OrderBy(x => x.SortIndex)
            .OrderBy(x => x.Id)
            .Page(page, size)
            .ToListAsync(ct);
        return (total, items);
    }
}
