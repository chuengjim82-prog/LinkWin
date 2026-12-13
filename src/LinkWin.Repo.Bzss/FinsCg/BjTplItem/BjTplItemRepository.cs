using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.FinsCg;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsCg;

public partial class BjTplItemRepository : RepositoryBase<BjTplItem>, IBjTplItemRepository
{
    public BjTplItemRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<BjTplItem?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(BjTplItem entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(BjTplItem entity) => UpdateEntityAsync(entity);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<BjTplItem> items)> PageAsync(int page, int size, string? keyword, long? cgBjTplId = null)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (cgBjTplId is long templateId)
            select = select.Where(x => x.CgBjTplId == templateId);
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
