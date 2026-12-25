using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface IDataRoleRepository : IRepository
{
    Task<DataRole?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<DataRole> items)> PageAsync(int page, int size, string? keyword, bool all = false, CancellationToken ct = default);
}
