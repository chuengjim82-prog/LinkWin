using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.FinsXs;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsXs;

public partial class BjInfoRepository : RepositoryBase<BjInfo>, IBjInfoRepository
{
    public BjInfoRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<BjInfo?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(BjInfo entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(BjInfo entity) => UpdateEntityAsync(entity);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<BjInfo> items)> PageAsync(int page, int size, string? keyword)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => (x.BjCode != null && x.BjCode.Contains(kw)) || (x.BjName != null && x.BjName.Contains(kw)) || (x.Statuss != null && x.Statuss.Contains(kw)) || (x.SettType != null && x.SettType.Contains(kw)) || (x.Currency != null && x.Currency.Contains(kw)) || (x.Remark != null && x.Remark.Contains(kw)) || (x.CreatorNic != null && x.CreatorNic.Contains(kw)) || (x.DeleterNic != null && x.DeleterNic.Contains(kw)));
        }
        var total = await select.CountAsync();
        var items = await select.Page(page, size).OrderByDescending(x => x.CreateTime).ToListAsync();
        return (total, items);
    }
}
