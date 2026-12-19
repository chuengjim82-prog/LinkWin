using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class Serv4ItemCostRepository : RepositoryBase<Serv4ItemCost, int>, IServ4ItemCostRepository
{
    public Serv4ItemCostRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Serv4ItemCost?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<int> InsertAsync(Serv4ItemCost entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(Serv4ItemCost entity, Serv4ItemCost? before = null) => UpdateEntityAsync(entity, before);
    public Task<int> SoftDeleteAsync(int id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<Serv4ItemCost> items)> PageAsync(int page, int size, string? keyword, int? servItemId, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (servItemId is int id)
            select = select.Where(x => x.ServItemId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
