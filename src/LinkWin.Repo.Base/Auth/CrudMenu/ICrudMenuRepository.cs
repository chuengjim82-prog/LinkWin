using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface ICrudMenuRepository : IRepository
{
    Task<CrudMenu?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<CrudMenu> items)> PageAsync(int page, int size, string? keyword, bool all = false, CancellationToken ct = default);
    Task<long> InsertAsync(CrudMenu entity);
    Task<int> UpdateAsync(CrudMenu entity, CrudMenu? before = null);
    Task<int> SoftDeleteAsync(long id);
}
