using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Abstractions;

namespace LinkWin.Repo.Base.Auth;

public partial interface ICrudMenuRepository : IRepository
{
    Task<CrudMenu?> GetAsync(long id);
    Task<(long total, List<CrudMenu> items)> PageAsync(int page, int size, string? keyword, bool all = false);
    Task<long> InsertAsync(CrudMenu entity);
    Task<int> UpdateAsync(CrudMenu entity);
    Task<int> SoftDeleteAsync(long id);
}
