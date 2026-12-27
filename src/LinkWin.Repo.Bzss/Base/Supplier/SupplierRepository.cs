using LinkWin.Repository.Localization;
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
        : base(fsql, currentUser, scope, "BZSS", "supplier.view") => _writer = new(fsql, currentUser);

    public Task<Supplier?> GetAsync(int id, CancellationToken ct = default) => GetScopedAsync(id, ct);
    public Task<int> InsertAsync(Supplier entity) => InsertScopedAsync(entity);
    public Task<int> UpdateAsync(Supplier entity, Supplier? before = null) => UpdateScopedAsync(entity, before);
    public Task<int> SoftDeleteAsync(int id) => DeleteScopedAsync(id);

    public async Task<(long total, List<Supplier> items)> PageAsync(int page, int size, string? keyword, int[]? ids = null, string? suppType = null, CancellationToken ct = default)
    {
        var select = await ScopedQueryAsync(ct);
        if (ids is { Length: > 0 }) select = select.Where(x => ids.Contains(x.Id));
        if (!string.IsNullOrEmpty(suppType)) select = select.Where(x => Fsql.Select<SupplierType>()
            .Any(t => t.SupplierId == x.Id && t.IsActived && !t.IsDeleted && t.SuppType == suppType));
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where("""
                (CHARINDEX(@kw, Code) = 1 OR
                 CHARINDEX(@kw, WebUrl) > 0 OR CHARINDEX(@kw, Contact) > 0 OR
                 CHARINDEX(@kw, Phone) > 0 OR CHARINDEX(@kw, Address) > 0 OR
                 CHARINDEX(@kw, Remark) > 0 OR Id IN (
                     SELECT SupplierId FROM dbo.tb_Base_SuppType
                     WHERE IsActived = 1 AND IsDeleted = 0 AND CHARINDEX(@kw, SuppType) > 0
                 ) OR
                """ + DataNameStore.Bzss.Matches() + ")", new { kw });
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
