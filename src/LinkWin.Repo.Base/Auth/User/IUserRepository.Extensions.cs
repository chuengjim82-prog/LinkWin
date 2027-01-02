using LinkWin.Ent.Base.Auth;

namespace LinkWin.Repo.Base.Auth;

public partial interface IUserRepository
{
    Task<List<(int Id, string? Code, int NameLtId, string? NameLtCn, AppsUser? Grant)>> AppOptionsAsync(int? userId, CancellationToken ct = default);
    Task<int> SaveWithAppsAsync(User entity, User? before, int[]? appIds, bool setLanguage = true, int? employeeId = null, AppAccess[]? grants = null);
    Task<User?> FindByUserNameAsync(string userName);
    Task<User?> FindByEmailAsync(string email);
    Task<bool> ExistsEmailAsync(string email, int? excludeUserId = null);
}
