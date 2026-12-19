using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.FinsXs;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsXs;

public partial class BjItemRepository : RepositoryBase<BjItem, int>, IBjItemRepository
{
    public BjItemRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<BjItem?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<bool> HasItemsAsync(int quoteId) =>
        Repo.Select.AnyAsync(x => !x.IsDeleted && x.XsBjInfoId == quoteId);
    public Task<int> InsertAsync(BjItem entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(BjItem entity, BjItem? before = null) => UpdateEntityAsync(entity, before);
    public Task<int> SoftDeleteAsync(int id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<BjItem> items)> PageAsync(int page, int size, string? keyword, int? xsBjInfoId = null, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (xsBjInfoId is int quoteId)
            select = select.Where(x => x.XsBjInfoId == quoteId);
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
