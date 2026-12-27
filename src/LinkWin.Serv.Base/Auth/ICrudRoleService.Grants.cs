using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Repo.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface ICrudRoleService
{
    Task<object> Grants(int roleId, CancellationToken ct);
    Task<int> SaveGrants(int roleId, CrudGrantDto input, CancellationToken ct);
}
