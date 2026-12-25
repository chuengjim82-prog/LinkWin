using System.Data.Common;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface ICrudInfoRepository
{
    Task<HierarchySession<CrudInfo>> OpenHierarchyAsync(DbTransaction tx);
    Task<int> NameAreaAsync(DbTransaction tx, int? nameLtId);
    Task<bool> AppExistsAsync(int appsId, DbTransaction tx);
    Task<bool> ValidData(int app, int id, DbTransaction tx);
    Task<bool> InUse(int id, DbTransaction tx);
}
