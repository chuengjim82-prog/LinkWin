using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface ICrudInfoRepository : IRepository
{
    Task<CrudInfo?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<CrudInfo> items)> PageAsync(int page, int size, string? keyword, bool all = false, CancellationToken ct = default);
    Task<long> InsertAsync(CrudInfo entity);
    Task<int> UpdateAsync(CrudInfo entity, CrudInfo? before = null);
    Task<int> SoftDeleteAsync(long id);
}
