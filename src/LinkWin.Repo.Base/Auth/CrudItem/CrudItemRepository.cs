using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class CrudItemRepository : RepositoryBase<CrudItem, int>, ICrudItemRepository
{
    public CrudItemRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<CrudItem?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<int> InsertAsync(CrudItem entity) => FunctionWrites.Save(Fsql, Current, entity);
    public Task<int> UpdateAsync(CrudItem entity, CrudItem? before = null) => FunctionWrites.Save(Fsql, Current, entity);
    public Task<int> SoftDeleteAsync(int id) => FunctionWrites.Save(Fsql, Current, new CrudItem { Id = id }, true);

    public async Task<(long total, List<CrudItem> items)> PageAsync(int page, int size, string? keyword, bool all = false, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => (x.Method != null && x.Method.Contains(kw)) || (x.ApiPath != null && x.ApiPath.Contains(kw)) || (x.Remark != null && x.Remark.Contains(kw)));
        }
        if (all)
        {
            var allItems = await select.OrderBy(x => x.Id).ToListAsync(ct);
            return (allItems.Count, allItems);
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
