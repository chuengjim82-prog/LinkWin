using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Ent.Base.Auth;
using LinkWin.Entity;
using LinkWin.Repo.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Serv.Base.Auth;

public partial interface IDataRoleService
{
    Task<object> Grants(int role, CancellationToken ct);
    Task<int> BatchRules(int role, DataRuleBatch input, CancellationToken ct);
    Task<int> ChangeGrant(int role, bool member, DataGrant grant, bool remove);
}
