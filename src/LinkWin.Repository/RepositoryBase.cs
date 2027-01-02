using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Core.Entities;

namespace LinkWin.Repository;

public abstract class RepositoryBase<TEntity, TKey>
    where TEntity : class, IAuditEntity<TKey>, new()
    where TKey : struct, IEquatable<TKey>
{
    protected readonly IFreeSql Fsql;
    protected readonly ICurrentUser Current;

    protected RepositoryBase(IFreeSql fsql, ICurrentUser current)
    {
        Fsql = fsql;
        Current = current;
    }

    protected IBaseRepository<TEntity> Repo => Fsql.GetRepository<TEntity>();

    protected Task<TEntity?> GetByIdAsync(TKey id, CancellationToken ct = default)
        => Repo.Select.Where(x => x.Id.Equals(id) && !x.IsDeleted).FirstAsync(ct)!;

    protected Task<TKey> InsertEntityAsync(TEntity entity) => InsertEntityAsync(entity, null);

    protected async Task<TKey> InsertEntityAsync(TEntity entity, IUnitOfWork? unit)
    {
        FillAuditOnInsert(entity);
        var repo = Repo;
        if (unit != null) repo.UnitOfWork = unit;
        var inserted = await repo.InsertAsync(entity);
        AuditChanges.Record(null, inserted);
        return inserted.Id;
    }

    protected async Task InsertEntitiesAsync(IEnumerable<TEntity> entities)
    {
        var list = entities.ToList();
        foreach (var e in list) FillAuditOnInsert(e);
        var inserted = await Repo.InsertAsync(list);
        foreach (var row in inserted) AuditChanges.Record(null,row);
    }

    protected Task<int> UpdateEntityAsync(TEntity entity, TEntity? before = null)
        => UpdateEntityAsync(entity, before, null);

    protected async Task<int> UpdateEntityAsync(TEntity entity, TEntity? before, IUnitOfWork? unit)
    {
        if (before != null && (!before.Id.Equals(entity.Id) || ReferenceEquals(before, entity)))
            throw new ArgumentException("更新前快照必须是同一条记录的独立副本", nameof(before));
        if (before == null && AuditChanges.Sink != null)
            before = await GetByIdAsync(entity.Id);
        if (entity is IUpdateAudit audit) FillAuditOnUpdate(audit);
        var update = Fsql.Update<TEntity>();
        if (unit != null) update.WithTransaction(unit.GetOrBeginTransaction());
        var count = await update.SetSource(entity)
            .IgnoreColumns(x => new { x.CreatorId, x.CreatorNic, x.CreateTime,
                x.IsDeleted, x.DeleterId, x.DeleterNic, x.DeleteTime })
            .Where(x => !x.IsDeleted)
            .ExecuteAffrowsAsync();
        if (count == 0) throw new BusinessException(MessageKeys.RecordDeleted, ApiCodes.NotFound);
        AuditChanges.Record(before, entity);
        return count;
    }

    protected async Task<int> SoftDeleteByIdAsync(TKey id)
    {
        // 仅在需要审计快照时锁定原记录，保证快照与条件更新对应同一版本。
        using var unit = AuditChanges.Sink == null ? null : Fsql.CreateUnitOfWork();
        var tx = unit?.GetOrBeginTransaction();
        TEntity? row = null;
        if (tx != null)
        {
            row = await Fsql.Select<TEntity>().WithTransaction(tx)
                .Where(x => x.Id.Equals(id) && !x.IsDeleted).ForUpdate().FirstAsync();
            if (row == null) return 0;
        }

        var now = DateTime.UtcNow;
        var userId = Current.UserId;
        var userNic = Current.UserNic;
        var update = Fsql.Update<TEntity>()
            .Where(x => x.Id.Equals(id) && !x.IsDeleted)
            .Set(x => x.IsDeleted, true)
            .Set(x => x.DeleterId, userId)
            .Set(x => x.DeleterNic, userNic)
            .Set(x => x.DeleteTime, now);
        if (tx != null) update.WithTransaction(tx);
        var count = await update.ExecuteAffrowsAsync();
        unit?.Commit();
        if (count > 0 && row != null)
        {
            var before = AuditChanges.Copy(row);
            row.IsDeleted = true;
            row.DeleterId = userId;
            row.DeleterNic = userNic;
            row.DeleteTime = now;
            AuditChanges.Record(before, row);
        }
        return count;
    }

    void FillAuditOnInsert(TEntity e)
    {
        e.CreatorId = Current.UserId;
        e.CreatorNic = Current.UserNic;
        e.CreateTime = DateTime.UtcNow;
        e.IsDeleted = false;
    }

    void FillAuditOnUpdate(IUpdateAudit e)
    {
        e.UpdaterId = Current.UserId;
        e.UpdaterNic = Current.UserNic;
        e.UpdateTime = DateTime.UtcNow;
    }
}
