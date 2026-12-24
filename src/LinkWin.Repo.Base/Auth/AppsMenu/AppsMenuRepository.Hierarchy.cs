using System.Data.Common;
using LinkWin.Repository.Localization;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class AppsMenuRepository
{
    public Task<HierarchySession<AppsMenu>> OpenHierarchyAsync(DbTransaction tx)
        => HierarchySession<AppsMenu>.OpenAsync(Fsql, tx, Current);

    public Task<int> NameAreaAsync(DbTransaction tx, int? nameLtId)
        => DataNameStore.Public.RequireAreaAsync(tx, "Auth.AppsMenu", nameLtId);
}
