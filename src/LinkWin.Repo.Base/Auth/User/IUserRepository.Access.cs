using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Base.Auth;

public partial interface IUserRepository
{
    Task<List<UserLinks>> Links(int[] ids, CancellationToken ct);
    Task<object> Members(int appId, bool super, CancellationToken ct);
    Task SetMember(int appId, int uid, AppAccess? access);
    Task SetMembers(int appId, int[] userIds, AppAccess? access, CancellationToken ct);
    Task<object> Sessions(Guid current, CancellationToken ct);
    Task Disconnect(long id, Guid current);
}
