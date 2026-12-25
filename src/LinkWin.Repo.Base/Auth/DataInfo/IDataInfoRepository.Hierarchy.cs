using System.Data.Common;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface IDataInfoRepository
{
    Task<HierarchySession<DataInfo>> OpenHierarchyAsync(DbTransaction tx);
    Task<int> NameAreaAsync(DbTransaction tx, int? nameLtId);
    Task<bool> IsReferencedAsync(int id, DbTransaction tx);
    Task<bool> AppExistsAsync(int appsId, DbTransaction tx);
}
