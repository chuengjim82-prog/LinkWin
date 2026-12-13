using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.FinsXs;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsXs;

public partial class BjItemRepository : RepositoryBase<BjItem>, IBjItemRepository
{
    public BjItemRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<BjItem?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(BjItem entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(BjItem entity) => UpdateEntityAsync(entity);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<BjItem> items)> PageAsync(int page, int size, string? keyword, long? xsBjInfoId = null)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (xsBjInfoId is long quoteId)
            select = select.Where(x => x.XsBjInfoId == quoteId);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => (x.Unit != null && x.Unit.Contains(kw)) || (x.Remark != null && x.Remark.Contains(kw)) || (x.CreatorNic != null && x.CreatorNic.Contains(kw)) || (x.DeleterNic != null && x.DeleterNic.Contains(kw)));
        }
        var total = await select.CountAsync();
        var items = await select.Page(page, size).OrderByDescending(x => x.CreateTime).ToListAsync();
        return (total, items);
    }
}
