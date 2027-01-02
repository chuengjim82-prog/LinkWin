using System.Data;
using System.Data.Common;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Core.Entities;

namespace LinkWin.Repository;

/// <summary>仅供菜单和功能的层级写操作使用，校验快照与写入共享同一数据库事务。</summary>
public sealed class HierarchySession<TEntity> where TEntity : class, IAuditEntity<int>, IUpdateAudit, new()
{
    private readonly IFreeSql _orm;
    private readonly DbTransaction _transaction;
    private readonly ICurrentUser _current;
    private readonly List<Action> _committed = new();
    private Dictionary<int,object?> _before = new();
    public IReadOnlyList<TEntity> Items { get; }

    private HierarchySession(IFreeSql orm, DbTransaction transaction, ICurrentUser current, List<TEntity> items)
        => (_orm, _transaction, _current, Items) = (orm, transaction, current, items);

    public static async Task<T> RunAsync<T>(IFreeSql orm, ICurrentUser current, Func<HierarchySession<TEntity>, Task<T>> action)
    {
        using var unit = orm.CreateUnitOfWork();
        unit.IsolationLevel = IsolationLevel.Serializable;
        var transaction = unit.GetOrBeginTransaction();
        var session = await OpenAsync(orm, transaction, current);
        var result = await action(session);
        unit.Commit();
        session.FlushAudit();
        return result;
    }

    // 菜单在语言写事务中调用，事务提交后才发送审计。
    public static async Task<HierarchySession<TEntity>> OpenAsync(IFreeSql orm, DbTransaction transaction, ICurrentUser current)
    {
        // Serializable 的范围锁覆盖空结果和新插入；更新锁避免两个写请求同时持有共享快照。
        var items = await orm.Select<TEntity>().WithTransaction(transaction)
            .Where(x => !x.IsDeleted).OrderBy(x => x.Id).ForUpdate().ToListAsync();
        var session = new HierarchySession<TEntity>(orm,transaction,current,items);
        session._before = items.ToDictionary(e=>e.Id,e=>AuditChanges.Copy(e));
        return session;
    }

    public void FlushAudit()
    {
        foreach (var emit in _committed) emit();
        _committed.Clear();
    }

    public async Task<int> InsertAsync(TEntity entity)
    {
        entity.CreatorId = _current.UserId;
        entity.CreatorNic = _current.UserNic;
        entity.CreateTime = DateTime.UtcNow;
        entity.IsDeleted = false;
        entity.Id = checked((int)await _orm.Insert(entity).WithTransaction(_transaction).ExecuteIdentityAsync());
        _committed.Add(()=>AuditChanges.Record(null,entity));
        return entity.Id;
    }

    public Task<int> UpdateAsync(TEntity entity)
    {
        entity.UpdaterId = _current.UserId;
        entity.UpdaterNic = _current.UserNic;
        entity.UpdateTime = DateTime.UtcNow;
        return SaveAsync(entity);
    }

    public Task<int> DeleteAsync(TEntity entity)
    {
        entity.IsDeleted = true;
        entity.DeleterId = _current.UserId;
        entity.DeleterNic = _current.UserNic;
        entity.DeleteTime = DateTime.UtcNow;
        return SaveAsync(entity);
    }

    private async Task<int> SaveAsync(TEntity entity)
    {
        var update = _orm.Update<TEntity>().WithTransaction(_transaction).SetSource(entity)
            .Where(x => !x.IsDeleted);
        if (entity.IsDeleted)
            update.UpdateColumns(x => new { x.IsDeleted, x.DeleterId, x.DeleterNic, x.DeleteTime });
        var count = await update.ExecuteAffrowsAsync();
        if (count == 0) throw new BusinessException(MessageKeys.RecordDeleted, ApiCodes.NotFound);
        _committed.Add(()=>AuditChanges.Record(_before.GetValueOrDefault(entity.Id),entity));
        return count;
    }
}
