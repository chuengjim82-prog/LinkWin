using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class SupplierRepository : CreatorScopedRepository<Supplier>, ISupplierRepository
{
    public SupplierRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser, ICreatorScope scope)
        : base(fsql, currentUser, scope, "BZSS", "supplier.view") { }

    public Task<Supplier?> GetAsync(int id, CancellationToken ct = default) => GetScopedAsync(id, ct);
    public Task<int> InsertAsync(Supplier entity) => InsertScopedAsync(entity);
    public Task<int> UpdateAsync(Supplier entity, Supplier? before = null) => UpdateScopedAsync(entity, before);
    public Task<int> SoftDeleteAsync(int id) => DeleteScopedAsync(id);

    public async Task<(long total, List<Supplier> items)> PageAsync(int page, int size, string? keyword, int[]? ids = null, string? suppType = null, CancellationToken ct = default)
    {
        var select = await ScopedQueryAsync(ct);
        if (ids is { Length: > 0 }) select = select.Where(x => ids.Contains(x.Id));
        if (!string.IsNullOrEmpty(suppType)) select = select.Where(x => x.SuppType == suppType);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.Code != null && x.Code.StartsWith(kw)) ||
                (x.NameEn != null && x.NameEn.Contains(kw)) ||
                (x.NameCn != null && x.NameCn.Contains(kw)) ||
                (x.NameLc != null && x.NameLc.Contains(kw)) ||
                (x.SuppType != null && x.SuppType.Contains(kw)) ||
                (x.WebUrl != null && x.WebUrl.Contains(kw)) ||
                (x.Contact != null && x.Contact.Contains(kw)) ||
                (x.Phone != null && x.Phone.Contains(kw)) ||
                (x.Address != null && x.Address.Contains(kw)) ||
                (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
