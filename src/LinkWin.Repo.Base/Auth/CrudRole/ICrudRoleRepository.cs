using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Abstractions;

namespace LinkWin.Repo.Base.Auth;

public partial interface ICrudRoleRepository : IRepository
{
    Task<CrudRole?> GetAsync(long id);
    Task<(long total, List<CrudRole> items)> PageAsync(int page, int size, string? keyword, bool all = false);
    Task<long> InsertAsync(CrudRole entity);
    Task<int> UpdateAsync(CrudRole entity);
    Task<int> SoftDeleteAsync(long id);
}
