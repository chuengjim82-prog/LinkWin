using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.File;
using LinkWin.Repository;

namespace LinkWin.Repo.File;

public sealed class UploadRepository(IFreeSql db) : FileRepositoryBase<UploadSession, int>(db), IUploadRepository
{
    public Task<UploadSession?> GetSessionAsync(string key, CancellationToken ct) =>
        Db.Select<UploadSession>().Where(x => x.SessionKey == key).FirstAsync(ct)!;

    private ISelect<UploadChunk> Uploaded(int sessionId) =>
        Db.Select<UploadChunk>().Where(x => x.SessionId == sessionId && x.Status == "Uploaded");

    public Task<UploadChunk?> GetPartAsync(int sessionId, int partNumber, CancellationToken ct) =>
        Uploaded(sessionId).Where(x => x.PartNumber == partNumber).FirstAsync(ct)!;

    public Task<List<int>> PartNumbersAsync(int sessionId, CancellationToken ct) =>
        Uploaded(sessionId).OrderBy(x => x.PartNumber).ToListAsync(x => x.PartNumber, ct);

    public Task<List<UploadChunk>> PartsAsync(int sessionId, CancellationToken ct) =>
        Uploaded(sessionId).OrderBy(x => x.PartNumber).ToListAsync(ct);

    public Task<FileForm?> CompletedFileAsync(UploadSession session, CancellationToken ct) =>
        Db.Select<FileForm>().Where(x => x.FileNameN == session.FileNameNew && x.OwnerId == session.OwnerId
            && (x.IsDeleted == false || x.IsDeleted == null)).FirstAsync(ct)!;

    public Task<List<UploadSession>> ExpiredUploadsAsync(DateTime cutoff, int afterId, int limit, CancellationToken ct) =>
        Db.Select<UploadSession>()
            .Where(x => x.Id > afterId && x.ExpireTime < cutoff &&
                (x.Status == "InProgress" || x.Status == "Expired" || x.Status == "Aborting"))
            .OrderBy(x => x.Id).Limit(limit)
            .ToListAsync(x => new UploadSession { Id = x.Id, SessionKey = x.SessionKey }, ct);

    public async Task<T> WithUploadLockAsync<T>(string sessionKey, Func<Task<T>> action, CancellationToken ct)
    {
        if (!Guid.TryParseExact(sessionKey, "N", out var key))
            throw new BusinessException("上传会话编号无效");

        return await FileOperationLock.RunAsync(Db, $"LinkWin.Upload.{key:N}", action, ct);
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
        var changed = await Db.Update<UploadSession>()
            .Set(x => x.Status, session.Status).Set(x => x.UpdateTime, session.UpdateTime)
            .Where(x => x.Id == session.Id && x.Status == expected).ExecuteAffrowsAsync();
        EnsureChanged(changed);
        AuditChanges.Record(before, session);
    }

    public async Task CommitUploadAsync(UploadSession session, FileForm file)
    {
        var before = AuditChanges.CaptureBefore(session);
        using var unit = Db.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        session.Status = "Completed";
        session.CompleteTime = session.UpdateTime = DateTime.UtcNow;
        EnsureChanged(await Db.Update<UploadSession>().WithTransaction(tx)
            .Set(x => x.Status, session.Status).Set(x => x.CompleteTime, session.CompleteTime)
            .Set(x => x.UpdateTime, session.UpdateTime)
            .Where(x => x.Id == session.Id && x.Status == "Completing").ExecuteAffrowsAsync());
        file.Id = checked((int)await Db.Insert(file).WithTransaction(tx).ExecuteIdentityAsync());
        if (file.Id <= 0) throw new BusinessException("保存文件记录失败");
        unit.Commit();
        AuditChanges.Record(null, file);
        AuditChanges.Record(before, session);
    }

    public async Task CommitPartAsync(UploadSession session, UploadChunk part)
    {
        var before = AuditChanges.CaptureBefore(session);
        using var unit = Db.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        part.Id = checked((int)await Db.Insert(part).WithTransaction(tx).ExecuteIdentityAsync());
        session.UploadedChunks = (int)await Db.Select<UploadChunk>().WithTransaction(tx)
            .Where(x => x.SessionId == session.Id && x.Status == "Uploaded").CountAsync();
        session.UpdateTime = DateTime.UtcNow;
        EnsureChanged(await Db.Update<UploadSession>().WithTransaction(tx)
            .Set(x => x.UploadedChunks, session.UploadedChunks).Set(x => x.UpdateTime, session.UpdateTime)
            .Where(x => x.Id == session.Id && x.Status == "InProgress").ExecuteAffrowsAsync());
        unit.Commit();
        AuditChanges.Record(null, part);
        AuditChanges.Record(before, session);
    }

    public async Task CommitAbortAsync(UploadSession session)
    {
        var before = AuditChanges.CaptureBefore(session);
        using var unit = Db.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        session.Status = "Aborted";
        session.UploadedChunks = 0;
        session.UpdateTime = DateTime.UtcNow;
        EnsureChanged(await Db.Update<UploadSession>().WithTransaction(tx)
            .Set(x => x.Status, session.Status).Set(x => x.UploadedChunks, 0).Set(x => x.UpdateTime, session.UpdateTime)
            .Where(x => x.Id == session.Id && x.Status == "Aborting")
            .ExecuteAffrowsAsync());
        var parts = await Db.Delete<UploadChunk>().WithTransaction(tx).Where(x => x.SessionId == session.Id).ExecuteDeletedAsync();
        unit.Commit();
        foreach (var part in parts) AuditChanges.Record(part, null);
        AuditChanges.Record(before, session);
    }

    private static void EnsureChanged(int count)
    {
        if (count != 1) throw new BusinessException("上传会话状态已变更，请重试", ApiCodes.Conflict);
    }
}
