using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class Serv3NameViewRepository : RepositoryBase<Serv3NameView, int>, IServ3NameViewRepository
{
    public Serv3NameViewRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Serv3NameView?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    public async Task<(long total, List<Serv3NameView> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.Code != null && x.Code.StartsWith(kw)) ||
                (x.NameEn != null && x.NameEn.Contains(kw)) ||
                (x.NameCn != null && x.NameCn.Contains(kw)) ||
                (x.ServKindCode != null && x.ServKindCode.StartsWith(kw)) ||
                (x.ServKindNameEn != null && x.ServKindNameEn.Contains(kw)) ||
                (x.ServKindNameCn != null && x.ServKindNameCn.Contains(kw)) ||
                (x.Remark != null && x.Remark.Contains(kw)));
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
