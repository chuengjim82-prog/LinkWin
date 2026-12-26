using System.Data.Common;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface ICrudRoleRepository
{
    Task CheckRoleWrite(DbTransaction tx, CrudRole role, string action);
    Task<HierarchySession<CrudRole>> OpenHierarchyAsync(DbTransaction tx);
    Task<int> NameAreaAsync(DbTransaction tx, int? nameLtId);
    Task<bool> AppExistsAsync(int appsId, DbTransaction tx);
    Task<bool> InUse(int id, DbTransaction tx);
}
