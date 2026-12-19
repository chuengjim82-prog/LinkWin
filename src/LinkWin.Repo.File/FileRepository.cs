using FreeSql;
using LinkWin.Repository;
using LinkWin.Ent.File;

namespace LinkWin.Repo.File;

public partial class FileRepository
{
    private readonly IFreeSql _db;

    public FileRepository(IFreeSql db) => _db = db;

    public ISelect<T> Select<T>() where T : class => _db.Select<T>();

    public ISelect<T1, T2> Select<T1, T2>() where T1 : class where T2 : class => _db.Select<T1, T2>();

    public async Task<T?> GetAsync<T>(object id, CancellationToken ct = default) where T : class
    {
        var entity = await _db.Select<T>(id).FirstAsync(ct);
        return entity;
    }

    public async Task MarkDeletedAsync(FileForm file, long? userId, string? userNic, FileDeleteTask? task)
    {
        var now = DateTime.UtcNow;
        using var unit = _db.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        var count = await _db.Update<FileForm>().WithTransaction(tx)
            .Where(x => x.Id == file.Id && (x.IsDeleted == false || x.IsDeleted == null))
            .Set(x => x.IsDeleted, true)
            .Set(x => x.DeleterId, userId)
            .Set(x => x.DeleterNic, userNic)
            .Set(x => x.DeleteTime, now)
            .ExecuteAffrowsAsync();
        if (count == 0) return;
        if (task != null)
        {
            task.CreateTime = task.NextAttemptUtc = now;
            if (await _db.Insert(task).WithTransaction(tx).ExecuteAffrowsAsync() != 1)
                throw new InvalidOperationException("无法登记文件删除任务");
        }
        unit.Commit();

        var before = AuditChanges.CaptureBefore(file);
        file.IsDeleted = true;
        file.DeleterId = userId;
        file.DeleterNic = userNic;
        file.DeleteTime = now;
        AuditChanges.Record(before, file);
    }

    public async Task<long> InsertAsync<T>(T entity) where T : class
    {
        var id = await _db.Insert(entity).ExecuteIdentityAsync();
        AuditChanges.Record(null,entity,id);
        return id;
    }

    public async Task<int> UpdateAsync<T>(T entity) where T : class
    {
        var before = AuditChanges.Sink==null ? null : await GetAsync<T>(entity);
        var count = await _db.Update<T>().SetSource(entity).ExecuteAffrowsAsync();
        if(count>0) AuditChanges.Record(before,entity);
        return count;
    }

    public async Task<int> DeleteAsync<T>(object id) where T : class
    {
        var rows=await _db.Delete<T>(id).ExecuteDeletedAsync();
        foreach(var row in rows) AuditChanges.Record(row,null);
        return rows.Count;
    }
}
