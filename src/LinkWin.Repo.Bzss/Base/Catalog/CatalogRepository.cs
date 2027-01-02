using System.Data.Common;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Ent.Bzss.Order;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public abstract class CatalogRepository<T>(IFreeSql orm, ICurrentUser user)
    : RepositoryBase<T, int>(orm, user), ICatalogRepository<T> where T : CatalogRow, new()
{
    public async Task<T> LockAsync(int id, DbTransaction tx) =>
        await Fsql.Select<T>().WithTransaction(tx).Where(x => x.Id == id && !x.IsDeleted).ForUpdate().FirstAsync()
            ?? throw new BusinessException(MessageKeys.RecordDeleted, ApiCodes.NotFound);

    public async Task<int> AreaAsync(T row, DbTransaction tx)
    {
        var area = await DataNameStore.Bzss.RequireAreaAsync(tx, "Base." + typeof(T).Name, row.Id == 0 ? null : row.NameLtId);
        if (row.Id != 0 && await Fsql.Select<T>().WithTransaction(tx)
            .AnyAsync(x => !x.IsDeleted && x.Id != row.Id && x.NameLtId == row.NameLtId))
            throw new BusinessException("多条记录关联同一名称，请先修复关联");
        return area;
    }

    public async Task PersistAsync(T row, DbTransaction tx)
    {
        if (row.Id == 0)
        {
            row.CreatorId = Current.UserId;
            row.CreatorNic = Current.UserNic;
            row.CreateTime = DateTime.UtcNow;
            row.Id = checked((int)await Fsql.Insert(row).WithTransaction(tx).ExecuteIdentityAsync());
            return;
        }
        if (row.IsDeleted)
        {
            row.DeleterId = Current.UserId;
            row.DeleterNic = Current.UserNic;
            row.DeleteTime = DateTime.UtcNow;
        }
        else
        {
            row.UpdaterId = Current.UserId;
            row.UpdaterNic = Current.UserNic;
            row.UpdateTime = DateTime.UtcNow;
        }
        if (await Fsql.Update<T>().WithTransaction(tx).SetSource(row)
            .Where(x => !x.IsDeleted).ExecuteAffrowsAsync() != 1)
            throw new BusinessException("记录已被删除，请刷新后重试");
    }
}
