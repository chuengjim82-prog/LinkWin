using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class FeeItemRepository : RepositoryBase<FeeItem>, IFeeItemRepository
{
    public FeeItemRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<FeeItem?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(FeeItem entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(FeeItem entity) => UpdateEntityAsync(entity);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<FeeItem> items)> PageAsync(int page, int size, string? keyword)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.NameEn != null && x.NameEn.Contains(kw)) ||
                (x.NameCn != null && x.NameCn.Contains(kw)) ||
                (x.ItemUnit != null && x.ItemUnit.Contains(kw)) ||
                (x.SuppType != null && x.SuppType.Contains(kw)) ||
                (x.Remark != null && x.Remark.Contains(kw)) ||
                (x.CreatorNic != null && x.CreatorNic.Contains(kw)) ||
                (x.UpdaterNic != null && x.UpdaterNic.Contains(kw)) ||
                (x.DeleterNic != null && x.DeleterNic.Contains(kw)));
        }
        var total = await select.CountAsync();
        var items = await select.OrderBy(x => x.Id).Page(page, size).ToListAsync();
        return (total, items);
    }
}
