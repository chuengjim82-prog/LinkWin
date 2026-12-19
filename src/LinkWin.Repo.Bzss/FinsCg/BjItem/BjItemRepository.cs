using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.FinsCg;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsCg;

public partial class BjItemRepository : RepositoryBase<BjItem>, IBjItemRepository
{
    public BjItemRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<BjItem?> GetAsync(long id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<bool> HasItemsAsync(long quoteId) =>
        Repo.Select.AnyAsync(x => !x.IsDeleted && x.CgBjInfoId == quoteId);
    public Task<long> InsertAsync(BjItem entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(BjItem entity, BjItem? before = null) => UpdateEntityAsync(entity, before);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<BjItem> items)> PageAsync(int page, int size, string? keyword, long? cgBjInfoId = null, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (cgBjInfoId is long quoteId)
            select = select.Where(x => x.CgBjInfoId == quoteId);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => (x.Unit != null && x.Unit.Contains(kw)) || (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
