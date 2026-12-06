using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Abstractions;

namespace LinkWin.Repo.Base.Auth;

public partial interface ICrudRoleCrudRepository : IRepository
{
    Task<CrudRoleCrud?> GetAsync(long id);
    Task<(long total, List<CrudRoleCrud> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertAsync(CrudRoleCrud entity);
    Task<int> UpdateAsync(CrudRoleCrud entity);
    Task<int> SoftDeleteAsync(long id);
}
