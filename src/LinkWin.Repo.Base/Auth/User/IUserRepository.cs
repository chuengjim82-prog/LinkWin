using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface IUserRepository : IRepository
{
    Task SetMyLanguageAsync(long? language, CancellationToken ct);
    Task<User?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<User> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<long> InsertAsync(User entity);
    Task<int> UpdateAsync(User entity, User? before = null);
    Task<int> SoftDeleteAsync(long id);
}
