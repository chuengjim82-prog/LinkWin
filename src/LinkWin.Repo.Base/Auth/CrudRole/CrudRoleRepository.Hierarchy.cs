using System.Data.Common;
using LinkWin.Repository.Localization;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class CrudRoleRepository
{
    public Task CheckRoleWrite(DbTransaction tx, CrudRole role, string action) =>
        RoleBoundary.Function(Fsql, tx, Current.UserId, role, action);

    public Task<HierarchySession<CrudRole>> OpenHierarchyAsync(DbTransaction tx)
        => HierarchySession<CrudRole>.OpenAsync(Fsql, tx, Current);

    public Task<int> NameAreaAsync(DbTransaction tx, int? nameLtId)
        => DataNameStore.Public.RequireAreaAsync(tx, "Auth.CrudRole", nameLtId);

    public Task<bool> AppExistsAsync(int appsId, DbTransaction tx)
        => Fsql.Select<AppsInfo>().WithTransaction(tx).AnyAsync(x => x.Id == appsId && !x.IsDeleted);
    public async Task<bool> InUse(int id, DbTransaction tx) =>
        await Fsql.Select<CrudRoleUser>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.CrudRoleId == id) ||
        await Fsql.Select<CrudRoleCrud>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.CrudRoleId == id);
}
