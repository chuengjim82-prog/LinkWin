using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class SupplierRepository : RepositoryBase<Supplier>, ISupplierRepository
{
    public SupplierRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Supplier?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(Supplier entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(Supplier entity) => UpdateEntityAsync(entity);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<Supplier> items)> PageAsync(int page, int size, string? keyword)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.Code != null && x.Code.Contains(kw)) ||
                (x.NameEn != null && x.NameEn.Contains(kw)) ||
                (x.NameCn != null && x.NameCn.Contains(kw)) ||
                (x.NameLc != null && x.NameLc.Contains(kw)) ||
                (x.SuppType != null && x.SuppType.Contains(kw)) ||
                (x.WebUrl != null && x.WebUrl.Contains(kw)) ||
                (x.Contact != null && x.Contact.Contains(kw)) ||
                (x.Phone != null && x.Phone.Contains(kw)) ||
                (x.Address != null && x.Address.Contains(kw)) ||
                (x.Remark != null && x.Remark.Contains(kw)) ||
                (x.CreatorNic != null && x.CreatorNic.Contains(kw)) ||
                (x.UpdaterNic != null && x.UpdaterNic.Contains(kw)) ||
                (x.DeleterNic != null && x.DeleterNic.Contains(kw)));
        }
        var total = await select.CountAsync();
        var items = await select.Page(page, size).OrderByDescending(x => x.CreateTime).ToListAsync();
        return (total, items);
    }
}
