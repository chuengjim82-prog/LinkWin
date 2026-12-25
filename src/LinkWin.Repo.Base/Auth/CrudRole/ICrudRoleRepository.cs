using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface ICrudRoleRepository : IRepository
{
    Task<CrudRole?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<CrudRole> items)> PageAsync(int page, int size, string? keyword, bool all = false, CancellationToken ct = default);
}
