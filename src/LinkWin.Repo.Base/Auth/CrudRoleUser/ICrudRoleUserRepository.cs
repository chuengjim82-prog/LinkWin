using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface ICrudRoleUserRepository : IRepository
{
    Task<CrudRoleUser?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<CrudRoleUser> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<long> InsertAsync(CrudRoleUser entity);
    Task<int> UpdateAsync(CrudRoleUser entity, CrudRoleUser? before = null);
    Task<int> SoftDeleteAsync(long id);
}
