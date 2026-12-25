using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class CrudRoleUserRepository : RepositoryBase<CrudRoleUser, int>, ICrudRoleUserRepository
{
    public CrudRoleUserRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<CrudRoleUser?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<int> InsertAsync(CrudRoleUser entity) => FunctionWrites.Save(Fsql, Current, entity);
    public Task<int> UpdateAsync(CrudRoleUser entity, CrudRoleUser? before = null) => FunctionWrites.Save(Fsql, Current, entity);
    public Task<int> SoftDeleteAsync(int id) => FunctionWrites.Save(Fsql, Current, new CrudRoleUser { Id = id }, true);

    public async Task<(long total, List<CrudRoleUser> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            if (!int.TryParse(kw, out var id)) return (0, new());
            select = select.Where(x => x.Id == id);
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
