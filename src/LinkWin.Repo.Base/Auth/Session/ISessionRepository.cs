using LinkWin.Ent.Base.Auth;

namespace LinkWin.Repo.Base.Auth;

public interface ISessionRepository : LinkWin.Repository.IRepository
{
    Task<List<SessionGrant>> GrantsAsync(int userId, Guid? session, bool includeLinkedApps);
    Task CreateAsync(User user, Guid id, Guid? priorId, byte[]? priorHash, byte[] newHash);
    Task<(User User, DateTime Expiry)> ReadAsync(Guid id, byte[] hash);
    Task<bool> RotateAsync(Guid id, byte[] hash, byte[] newHash);
    Task RevokeAsync(Guid? id, byte[]? hash, int? allForUser);
}
