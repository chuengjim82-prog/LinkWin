using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial class Serv4ItemCostViewRepository : RepositoryBase<Serv4ItemCostView, int>, IServ4ItemCostViewRepository
{
    public Serv4ItemCostViewRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Serv4ItemCostView?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    public async Task<(long total, List<Serv4ItemCostView> items)> PageAsync(int page, int size, string? keyword, int? servKindId, int? servItemId, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (servKindId is int kindId)
            select = select.Where(x => x.ServKindId == kindId);
        if (servItemId is int id)
            select = select.Where(x => x.ServItemId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where($"""
                (CHARINDEX(@kw,ServItemCode)=1 OR CHARINDEX(@kw,Remark)>0 OR CHARINDEX(@kw,ServStatusCode)>0
                 OR {DataNameStore.Bzss.Matches(nameof(Serv4ItemCostView.ServStatusNameLtId))}
                 OR {DataNameStore.Bzss.Matches(nameof(Serv4ItemCostView.ServItemNameLtId))} OR {DataNameStore.Bzss.Matches(nameof(Serv4ItemCostView.FeeItemNameLtId))})
                """, new { kw });
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.ServItemIndex).OrderBy(x => x.ServItemId)
            .OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
