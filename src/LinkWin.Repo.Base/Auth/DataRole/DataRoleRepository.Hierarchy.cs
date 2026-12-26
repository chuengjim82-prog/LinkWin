using System.Data.Common;
using LinkWin.Repository.Localization;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class DataRoleRepository
{
    public Task CheckRoleWrite(DbTransaction tx, DataRole role, string action, int? newMember, int[] resources) =>
        RoleBoundary.Data(Fsql, tx, Current.UserId, role, action, newMember, resources);

    public Task<HierarchySession<DataRole>> OpenHierarchyAsync(DbTransaction tx)
        => HierarchySession<DataRole>.OpenAsync(Fsql, tx, Current);

    public Task<int> NameAreaAsync(DbTransaction tx, int? nameLtId)
        => DataNameStore.Public.RequireAreaAsync(tx, "Auth.DataRole", nameLtId);

    public Task<bool> AppExistsAsync(int appsId, DbTransaction tx)
        => Fsql.Select<AppsInfo>().WithTransaction(tx).AnyAsync(x => x.Id == appsId && !x.IsDeleted);
    public async Task<bool> InUse(int id, DbTransaction tx) =>
        await Fsql.Select<DataRoleUser>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.DataRoleId == id) ||
        await Fsql.Select<DataRoleRule>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.DataRoleId == id);
}
