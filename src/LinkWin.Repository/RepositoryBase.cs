using FreeSql;
using LinkWin.Core.Entities;

namespace LinkWin.Repository;

public abstract class RepositoryBase<TEntity> where TEntity : class, IAuditEntity, new()
{
    protected readonly IFreeSql Fsql;
    protected readonly ICurrentUser Current;

    protected RepositoryBase(IFreeSql fsql, ICurrentUser current)
    {
        Fsql = fsql;
        Current = current;
    }

    protected IBaseRepository<TEntity> Repo => Fsql.GetRepository<TEntity>();

    protected Task<TEntity?> GetByIdAsync(long id)
        => Repo.Select.Where(x => x.Id == id && !x.IsDeleted).FirstAsync()!;

    protected async Task<long> InsertEntityAsync(TEntity entity)
    {
        FillAuditOnInsert(entity);
        var inserted = await Repo.InsertAsync(entity);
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

    protected async Task<int> UpdateEntityAsync(TEntity entity, TEntity? before = null)
    {
        if (before != null && (before.Id != entity.Id || ReferenceEquals(before, entity)))
            throw new ArgumentException("更新前快照必须是同一条记录的独立副本", nameof(before));
        if (before == null && AuditChanges.Sink != null)
            before = await GetByIdAsync(entity.Id);
        FillAuditOnUpdate(entity);
        var count = await Repo.UpdateAsync(entity);
        if (count > 0) AuditChanges.Record(before,entity);
        return count;
    }

    protected async Task<int> SoftDeleteByIdAsync(long id)
    {
        var e = await GetByIdAsync(id);
        if (e == null) return 0;
        var before = AuditChanges.Copy(e);
        e.IsDeleted = true;
        e.DeleterId = Current.UserId;
        e.DeleterNic = Current.UserNic;
        e.DeleteTime = DateTime.UtcNow;
        var count = await Repo.UpdateAsync(e);
        if (count > 0) AuditChanges.Record(before,e);
        return count;
    }

    void FillAuditOnInsert(TEntity e)
    {
        e.CreatorId = Current.UserId;
        e.CreatorNic = Current.UserNic;
        e.CreateTime = DateTime.UtcNow;
        e.IsDeleted = false;
    }

    void FillAuditOnUpdate(TEntity e)
    {
        e.UpdaterId = Current.UserId;
        e.UpdaterNic = Current.UserNic;
        e.UpdateTime = DateTime.UtcNow;
    }
}
