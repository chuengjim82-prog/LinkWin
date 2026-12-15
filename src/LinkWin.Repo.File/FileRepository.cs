using FreeSql;
using LinkWin.Repository;
using LinkWin.Ent.File;

namespace LinkWin.Repo.File;

public class FileRepository
{
    private readonly IFreeSql _db;

    public FileRepository(IFreeSql db) => _db = db;

    public ISelect<T> Select<T>() where T : class => _db.Select<T>();

    public ISelect<T1, T2> Select<T1, T2>() where T1 : class where T2 : class => _db.Select<T1, T2>();

    public async Task<T?> GetAsync<T>(object id) where T : class
    {
        var entity = await _db.Select<T>(id).FirstAsync();
        return entity;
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

    public async Task<int> DeleteChunksAsync(long sessionId)
    {
        var rows=await _db.Delete<UploadChunk>().Where(x=>x.SessionId==sessionId).ExecuteDeletedAsync();
        foreach(var row in rows) AuditChanges.Record(row,null);
        return rows.Count;
    }
}
