using LinkWin.Ent.Base.Auth;

namespace LinkWin.Repo.Base.Auth;

public partial interface IUserRepository
{
    Task<List<(long Id, string? Code, string? Name, bool Granted)>> AppOptionsAsync(long? userId);
    Task<long> SaveWithAppsAsync(User entity, User? before, long[] appIds);
    Task<User?> FindByUserNameAsync(string userName);
    Task<User?> FindByEmailAsync(string email);
    Task<bool> ExistsEmailAsync(string email, long? excludeUserId = null);
}
