using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Basc;
using LinkWin.Repo.Base.Abstractions;

namespace LinkWin.Repo.Bzss.Basc;

public partial class OptionItemRepository : RepositoryBase<OptionItem>, IOptionItemRepository
{
    public OptionItemRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<OptionItem?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(OptionItem entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(OptionItem entity) => UpdateEntityAsync(entity);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<OptionItem> items)> PageAsync(int page, int size, string? keyword)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => (x.ItemCode != null && x.ItemCode.Contains(kw)) || (x.ItemName != null && x.ItemName.Contains(kw)) || (x.Remark != null && x.Remark.Contains(kw)) || (x.CreatorNic != null && x.CreatorNic.Contains(kw)) || (x.UpdaterNic != null && x.UpdaterNic.Contains(kw)) || (x.DeleterNic != null && x.DeleterNic.Contains(kw)));
        }
        var total = await select.CountAsync();
        var items = await select.Page(page, size).OrderByDescending(x => x.CreateTime).ToListAsync();
        return (total, items);
    }

}
