using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.File;
using LinkWin.Repository;

namespace LinkWin.Repo.File;

public partial class FileRepository
{
    // 每个上传会话独立互斥，跨进程生效。限制占用的锁连接，给短事务保留连接。
    private static readonly SemaphoreSlim LockSlots = new(8, 8);

    public async Task<T> WithUploadLockAsync<T>(string sessionKey, Func<Task<T>> action, CancellationToken ct)
    {
        if (!Guid.TryParseExact(sessionKey, "N", out var key))
            throw new BusinessException("上传会话编号无效");

        return await WithLockAsync($"LinkWin.Upload.{key:N}", action, ct);
    }

    public Task<T> WithDeleteLockAsync<T>(long fileId, Func<Task<T>> action, CancellationToken ct) =>
        WithLockAsync($"LinkWin.FileDelete.{fileId}", action, ct);

    private async Task<T> WithLockAsync<T>(string resourceName, Func<Task<T>> action, CancellationToken ct)
    {
        await LockSlots.WaitAsync(ct);
        try
        {
            using var lease = await _db.Ado.MasterPool.GetAsync(ct);
            var connection = lease.Value;
            await using var command = connection.CreateCommand();
            var resource = command.CreateParameter();
            resource.ParameterName = "@resource";
            resource.Value = resourceName;
            command.Parameters.Add(resource);
            command.CommandText = """
                DECLARE @result int;
                EXEC @result = sys.sp_getapplock @Resource=@resource, @LockMode='Exclusive',
                    @LockOwner='Session', @LockTimeout=5000;
                SELECT @result;
                """;
            int status;
            try { status = (int)(await command.ExecuteScalarAsync(ct))!; }
            catch
            {
                // 命令取消时可能已取得锁，不能把未知锁状态的会话直接归还。
                await connection.CloseAsync();
                throw;
            }
            if (status < 0) throw new BusinessException("文件正在处理中，请稍后重试", ApiCodes.Conflict);
            try
            {
                ct.ThrowIfCancellationRequested();
                return await action();
            }
            finally
            {
                command.CommandText = """
                    DECLARE @result int;
                    EXEC @result = sys.sp_releaseapplock @Resource=@resource, @LockOwner='Session';
                    SELECT @result;
                    """;
                try
                {
                    if ((int)(await command.ExecuteScalarAsync())! < 0) await connection.CloseAsync();
                }
                catch
                {
                    await connection.CloseAsync();
                    throw;
                }
            }
        }
        finally { LockSlots.Release(); }
    }

    public Task MarkCompletingAsync(UploadSession session) => TransitionAsync(session, "InProgress", "Completing");

    public Task MarkAbortingAsync(UploadSession session)
    {
        if (session.Status is not ("InProgress" or "Completing" or "Expired"))
            throw new BusinessException("当前上传状态不能取消", ApiCodes.Conflict);
        return TransitionAsync(session, session.Status, "Aborting");
    }

    private async Task TransitionAsync(UploadSession session, string expected, string next)
    {
        var before = AuditChanges.CaptureBefore(session);
        session.Status = next;
        session.UpdateTime = DateTime.UtcNow;
        var changed = await _db.Update<UploadSession>()
            .Set(x => x.Status, session.Status).Set(x => x.UpdateTime, session.UpdateTime)
            .Where(x => x.Id == session.Id && x.Status == expected).ExecuteAffrowsAsync();
        EnsureChanged(changed);
        AuditChanges.Record(before, session);
    }

    public async Task CommitUploadAsync(UploadSession session, FileForm file)
    {
        var before = AuditChanges.CaptureBefore(session);
        using var unit = _db.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        session.Status = "Completed";
        session.CompleteTime = session.UpdateTime = DateTime.UtcNow;
        EnsureChanged(await _db.Update<UploadSession>().WithTransaction(tx)
            .Set(x => x.Status, session.Status).Set(x => x.CompleteTime, session.CompleteTime)
            .Set(x => x.UpdateTime, session.UpdateTime)
            .Where(x => x.Id == session.Id && x.Status == "Completing").ExecuteAffrowsAsync());
        file.Id = await _db.Insert(file).WithTransaction(tx).ExecuteIdentityAsync();
        if (file.Id <= 0) throw new BusinessException("保存文件记录失败");
        unit.Commit();
        AuditChanges.Record(null, file);
        AuditChanges.Record(before, session);
    }

    public async Task CommitPartAsync(UploadSession session, UploadChunk part)
    {
        var before = AuditChanges.CaptureBefore(session);
        using var unit = _db.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        part.Id = await _db.Insert(part).WithTransaction(tx).ExecuteIdentityAsync();
        session.UploadedChunks = (int)await _db.Select<UploadChunk>().WithTransaction(tx)
            .Where(x => x.SessionId == session.Id && x.Status == "Uploaded").CountAsync();
        session.UpdateTime = DateTime.UtcNow;
        EnsureChanged(await _db.Update<UploadSession>().WithTransaction(tx)
            .Set(x => x.UploadedChunks, session.UploadedChunks).Set(x => x.UpdateTime, session.UpdateTime)
            .Where(x => x.Id == session.Id && x.Status == "InProgress").ExecuteAffrowsAsync());
        unit.Commit();
        AuditChanges.Record(null, part);
        AuditChanges.Record(before, session);
    }

    public async Task CommitAbortAsync(UploadSession session)
    {
        var before = AuditChanges.CaptureBefore(session);
        using var unit = _db.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        session.Status = "Aborted";
        session.UploadedChunks = 0;
        session.UpdateTime = DateTime.UtcNow;
        EnsureChanged(await _db.Update<UploadSession>().WithTransaction(tx)
            .Set(x => x.Status, session.Status).Set(x => x.UploadedChunks, 0).Set(x => x.UpdateTime, session.UpdateTime)
            .Where(x => x.Id == session.Id && x.Status == "Aborting")
            .ExecuteAffrowsAsync());
        var parts = await _db.Delete<UploadChunk>().WithTransaction(tx).Where(x => x.SessionId == session.Id).ExecuteDeletedAsync();
        unit.Commit();
        foreach (var part in parts) AuditChanges.Record(part, null);
        AuditChanges.Record(before, session);
    }

    private static void EnsureChanged(int count)
    {
        if (count != 1) throw new BusinessException("上传会话状态已变更，请重试", ApiCodes.Conflict);
    }
}
