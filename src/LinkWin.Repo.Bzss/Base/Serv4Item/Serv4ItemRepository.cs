using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial class Serv4ItemRepository : CatalogRepository<Serv4Item>, IServ4ItemRepository
{
    public Serv4ItemRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<bool> HasCompositionAsync(int id, System.Data.Common.DbTransaction tx) =>
        Fsql.Select<Services>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.ServItemId == id);

    public async Task<bool> HasTemplateAsync(int id, System.Data.Common.DbTransaction tx) =>
        await Fsql.Select<FeeItemX>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.ServItemId == id) ||
        await Fsql.Select<Serv4ItemAttn>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.ServItemId == id) ||
        await Fsql.Select<Serv4ItemCost>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.ServItemId == id);

    public Task<bool> HasStatusAsync(int id, System.Data.Common.DbTransaction tx) =>
        Fsql.Select<Serv6Status>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.ServItemId == id);

    public Task<Serv4Item?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    public async Task<(long total, List<Serv4Item> items)> PageAsync(int page, int size, string? keyword, int? servKindId, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (servKindId is int id)
            select = select.Where(x => x.ServKindId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where("(CHARINDEX(@kw,Code)=1 OR CHARINDEX(@kw,Remark)>0 OR "
                + DataNameStore.Bzss.Matches() + ")", new { kw });
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
