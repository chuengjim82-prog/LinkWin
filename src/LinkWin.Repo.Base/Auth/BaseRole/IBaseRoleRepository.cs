using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Abstractions;

namespace LinkWin.Repo.Base.Auth;

public partial interface IBaseRoleRepository : IRepository
{
    Task<BaseRole?> GetAsync(long id);
    Task<(long total, List<BaseRole> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertAsync(BaseRole entity);
    Task<int> UpdateAsync(BaseRole entity);
    Task<int> SoftDeleteAsync(long id);
}
