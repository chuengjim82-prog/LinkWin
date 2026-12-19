using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class Serv4ItemRepository : RepositoryBase<Serv4Item, int>, IServ4ItemRepository
{
    public Serv4ItemRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<bool> HasCompositionAsync(int id) =>
        Fsql.Select<Services>().AnyAsync(x => !x.IsDeleted && x.ServItemId == id);

    public Task<Serv4Item?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<int> InsertAsync(Serv4Item entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(Serv4Item entity, Serv4Item? before = null) => UpdateEntityAsync(entity, before);
    public Task<int> SoftDeleteAsync(int id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<Serv4Item> items)> PageAsync(int page, int size, string? keyword, int? servKindId, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (servKindId is int id)
            select = select.Where(x => x.ServKindId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.Code != null && x.Code.StartsWith(kw)) ||
                (x.NameEn != null && x.NameEn.Contains(kw)) ||
                (x.NameCn != null && x.NameCn.Contains(kw)) ||
                (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
