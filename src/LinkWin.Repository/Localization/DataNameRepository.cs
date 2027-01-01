using System.Data.Common;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;

namespace LinkWin.Repository.Localization;

public interface IDataNameRepository<T> : IRepository where T : class, IDataNameRow, new()
{
    Task<T> LockAsync(int id, DbTransaction tx);
    Task<int> NameAreaAsync(DbTransaction tx, T row);
    Task InsertAsync(T row, DbTransaction tx);
    Task SaveAsync(T row, DbTransaction tx);
    Task<Action> DeleteNamedAsync(int id, ILanguageWriteSession session);
}

// 适用于单个非空 NameLtId 的自增表。层级、组合和兼容旧列的表继续使用各自的仓储。
public abstract class DataNameRepository<T>(IFreeSql orm, ICurrentUser user, DataNameStore names,
    string areaCode, string label) : RepositoryBase<T, int>(orm, user), IDataNameRepository<T>
    where T : class, IDataNameRow, new()
{
    public virtual async Task<T> LockAsync(int id, DbTransaction tx) =>
        await Fsql.Select<T>().WithTransaction(tx).Where(x => x.Id == id && !x.IsDeleted)
            .ForUpdate().FirstAsync() ?? throw new BusinessException($"{label}不存在或已删除，请刷新后重试", ApiCodes.NotFound);

    public async Task<int> NameAreaAsync(DbTransaction tx, T row)
    {
        var linked = row.Id != 0 && !(AllowMissingName && row.NameLtId == 0);
        if (linked && row.NameLtId <= 0) throw new BusinessException($"{label}名称关联无效");
        var area = await names.RequireAreaAsync(tx, areaCode, linked ? row.NameLtId : null);
        if (linked && await Fsql.Select<T>().WithTransaction(tx)
            .AnyAsync(x => !x.IsDeleted && x.Id != row.Id && x.NameLtId == row.NameLtId))
            throw new BusinessException($"多个{label}关联同一名称，请先修复关联");
        return area;
    }

    protected virtual bool AllowMissingName => false;
    protected virtual Task ValidateDeleteAsync(T row, DbTransaction tx) => Task.CompletedTask;

    public async Task InsertAsync(T row, DbTransaction tx)
    {
        row.CreatorId = Current.UserId;
        row.CreatorNic = Current.UserNic;
        row.CreateTime = DateTime.UtcNow;
        row.Id = checked((int)await Fsql.Insert(row).WithTransaction(tx).ExecuteIdentityAsync());
    }

    public async Task SaveAsync(T row, DbTransaction tx)
    {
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
            throw new BusinessException($"{label}已变更，请刷新后重试");
    }

    // 业务引用检查与名称删除必须使用同一事务，提交成功后再写审计。
    public async Task<Action> DeleteNamedAsync(int id, ILanguageWriteSession session)
    {
        var tx = session.Transaction;
        var row = await LockAsync(id, tx);
        await ValidateDeleteAsync(row, tx);
        var before = AuditChanges.CaptureBefore(row);
        await NameAreaAsync(tx, row);
        if (row.NameLtId > 0) await session.DeleteAsync(row.NameLtId);
        row.IsDeleted = true;
        await SaveAsync(row, tx);
        return () => AuditChanges.Record(before, row);
    }
}
