using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface IBaseRoleRepository : IRepository
{
    Task<BaseRole?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<BaseRole> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<long> InsertAsync(BaseRole entity);
    Task<int> UpdateAsync(BaseRole entity, BaseRole? before = null);
    Task<int> SoftDeleteAsync(long id);
}
