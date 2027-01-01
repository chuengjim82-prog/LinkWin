using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial class Serv1KindRepository : CatalogRepository<Serv1Kind>, IServ1KindRepository
{
    public Serv1KindRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public async Task<bool> HasChildrenAsync(int id, System.Data.Common.DbTransaction tx) =>
        await Fsql.Select<FeeItemX>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.ServKindId == id) ||
        await Fsql.Select<Serv2Type>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.ServKindId == id) ||
        await Fsql.Select<Serv3Name>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.ServKindId == id) ||
        await Fsql.Select<Serv5Attn>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.ServKindId == id) ||
        await Fsql.Select<Serv4ItemAttn>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.ServKindId == id) ||
        await Fsql.Select<Serv4ItemCost>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.ServKindId == id) ||
        await Fsql.Select<Serv4Item>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.ServKindId == id);

    public Task<Serv1Kind?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    public async Task<(long total, List<Serv1Kind> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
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
