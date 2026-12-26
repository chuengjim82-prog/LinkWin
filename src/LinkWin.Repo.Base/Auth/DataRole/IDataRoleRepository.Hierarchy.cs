using System.Data.Common;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface IDataRoleRepository
{
    Task CheckRoleWrite(DbTransaction tx, DataRole role, string action, int? newMember, int[] resources);
    Task<HierarchySession<DataRole>> OpenHierarchyAsync(DbTransaction tx);
    Task<int> NameAreaAsync(DbTransaction tx, int? nameLtId);
    Task<bool> AppExistsAsync(int appsId, DbTransaction tx);
    Task<bool> InUse(int id, DbTransaction tx);
}
