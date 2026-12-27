using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface IUserRepository : IRepository
{
    Task<List<LinkWin.Ent.Base.Basc.OptionItem>> TimeZonesAsync(CancellationToken ct);
    Task SetMyTimeZoneAsync(string? code, CancellationToken ct);
    Task SetMyAvatarAsync(int avatarId, CancellationToken ct);
    Task SetMyLanguageAsync(int? language, CancellationToken ct);
    Task<User?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<User> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<int> InsertAsync(User entity);
    Task<int> UpdateAsync(User entity, User? before = null);
    Task<int> SoftDeleteAsync(int id);
}
