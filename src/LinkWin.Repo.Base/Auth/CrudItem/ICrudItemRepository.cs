using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface ICrudItemRepository : IRepository
{
    Task<CrudItem?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<CrudItem> items)> PageAsync(int page, int size, string? keyword, bool all = false, CancellationToken ct = default);
    Task<long> InsertAsync(CrudItem entity);
    Task<int> UpdateAsync(CrudItem entity, CrudItem? before = null);
    Task<int> SoftDeleteAsync(long id);
}
