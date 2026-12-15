using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.FinsCg;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsCg;

public partial class BjTplInfoRepository : RepositoryBase<BjTplInfo>, IBjTplInfoRepository
{
    public BjTplInfoRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<BjTplInfo?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(BjTplInfo entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(BjTplInfo entity, BjTplInfo? before = null) => UpdateEntityAsync(entity, before);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<BjTplInfo> items)> PageAsync(int page, int size, string? keyword)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => (x.BjCode != null && x.BjCode.StartsWith(kw)) || (x.BjName != null && x.BjName.Contains(kw)) || (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync();
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync();
        return (total, items);
    }

}
