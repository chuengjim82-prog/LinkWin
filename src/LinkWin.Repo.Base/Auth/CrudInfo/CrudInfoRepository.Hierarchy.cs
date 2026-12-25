using System.Data.Common;
using LinkWin.Repository.Localization;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class CrudInfoRepository
{
    public Task<HierarchySession<CrudInfo>> OpenHierarchyAsync(DbTransaction tx)
        => HierarchySession<CrudInfo>.OpenAsync(Fsql, tx, Current);

    public Task<int> NameAreaAsync(DbTransaction tx, int? nameLtId)
        => DataNameStore.Public.RequireAreaAsync(tx, "Auth.CrudInfo", nameLtId);

    public Task<bool> AppExistsAsync(int appsId, DbTransaction tx)
        => Fsql.Select<AppsInfo>().WithTransaction(tx).AnyAsync(x => x.Id == appsId && !x.IsDeleted);
    public Task<bool> ValidData(int app, int id, DbTransaction tx) =>
        Fsql.Select<DataInfo>().WithTransaction(tx).AnyAsync(x => x.Id == id && x.AppsId == app && x.DataType == 2 && !x.IsDeleted);

    public async Task<bool> InUse(int id, DbTransaction tx) =>
        await Fsql.Select<CrudItem>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.CrudInfoId == id) ||
        await Fsql.Select<AppsMenu>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.CrudInfoId == id) ||
        await Fsql.Select<CrudRoleCrud>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.CrudInfoId == id);
}
