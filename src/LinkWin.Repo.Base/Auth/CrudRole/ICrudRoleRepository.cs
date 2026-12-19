using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface ICrudRoleRepository : IRepository
{
    Task<CrudRole?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<CrudRole> items)> PageAsync(int page, int size, string? keyword, bool all = false, CancellationToken ct = default);
    Task<long> InsertAsync(CrudRole entity);
    Task<int> UpdateAsync(CrudRole entity, CrudRole? before = null);
    Task<int> SoftDeleteAsync(long id);
}
