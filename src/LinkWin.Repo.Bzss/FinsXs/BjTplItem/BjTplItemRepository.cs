using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.FinsXs;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsXs;

public partial class BjTplItemRepository : RepositoryBase<BjTplItem>, IBjTplItemRepository
{
    public BjTplItemRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<BjTplItem?> GetAsync(long id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<bool> HasItemsAsync(long templateId) =>
        Repo.Select.AnyAsync(x => !x.IsDeleted && x.XsBjTplId == templateId);
    public Task<long> InsertAsync(BjTplItem entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(BjTplItem entity, BjTplItem? before = null) => UpdateEntityAsync(entity, before);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<BjTplItem> items)> PageAsync(int page, int size, string? keyword, long? xsBjTplId = null, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (xsBjTplId is long templateId)
            select = select.Where(x => x.XsBjTplId == templateId);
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
