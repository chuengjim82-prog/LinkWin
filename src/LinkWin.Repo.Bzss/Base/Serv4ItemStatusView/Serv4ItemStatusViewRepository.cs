using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial class Serv4ItemStatusViewRepository : RepositoryBase<Serv4ItemStatusView, int>, IServ4ItemStatusViewRepository
{
    public Serv4ItemStatusViewRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Serv4ItemStatusView?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    public async Task<(long total, List<Serv4ItemStatusView> items)> PageAsync(int page, int size, string? keyword, int? servItemId, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (servItemId is int id)
            select = select.Where(x => x.ServItemId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where($"""
                (CHARINDEX(@kw,Statuss)>0 OR CHARINDEX(@kw,CONVERT(varchar(12),Statusi))>0 OR CHARINDEX(@kw,ServItemCode)=1 OR CHARINDEX(@kw,Remark)>0
                 OR {DataNameStore.Bzss.Matches(nameof(Serv4ItemStatusView.ServItemNameLtId))} OR {DataNameStore.Bzss.Matches(nameof(Serv4ItemStatusView.DefStatusNameLtId))})
                """, new { kw });
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.ServItemIndex).OrderBy(x => x.ServItemId)
            .OrderBy(x => x.DefStatusIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}