using LinkWin.Ent.Base.Auth;

namespace LinkWin.Repo.Base.Auth;

public partial interface IUserRepository
{
    Task<List<(long Id, string? Code, string? Name, bool Granted)>> AppOptionsAsync(long? userId, CancellationToken ct = default);
    Task<long> SaveWithAppsAsync(User entity, User? before, long[]? appIds, bool setLanguage = true);
    Task<User?> FindByUserNameAsync(string userName);
    Task<User?> FindByEmailAsync(string email);
    Task<bool> ExistsEmailAsync(string email, long? excludeUserId = null);
}
