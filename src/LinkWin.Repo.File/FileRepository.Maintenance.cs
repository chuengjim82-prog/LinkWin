using LinkWin.Ent.File;

namespace LinkWin.Repo.File;

public partial class FileRepository
{
    public Task<List<long>> DueDeletesAsync(DateTime now, int limit, CancellationToken ct) =>
        _db.Select<FileDeleteTask>().Where(t => t.NextAttemptUtc <= now)
            .OrderBy(t => t.NextAttemptUtc).OrderBy(t => t.FileId)
            .Limit(limit).ToListAsync(t => t.FileId, ct);

    public Task<int> FinishDeleteAsync(long fileId) =>
        _db.Delete<FileDeleteTask>().Where(x => x.FileId == fileId).ExecuteAffrowsAsync();

    public Task<int> RetryDeleteAsync(FileDeleteTask task, string reason)
    {
        var minutes = Math.Min(60, 1 << Math.Min(task.Attempts, 6));
        var next = DateTime.UtcNow.AddMinutes(minutes);
        return _db.Update<FileDeleteTask>().Where(x => x.FileId == task.FileId)
            .Set(x => x.Attempts, task.Attempts + 1)
            .Set(x => x.NextAttemptUtc, next)
            .Set(x => x.LastError, reason)
            .ExecuteAffrowsAsync();
    }

    public Task<List<UploadSession>> ExpiredUploadsAsync(DateTime cutoff, long afterId, int limit, CancellationToken ct) =>
        _db.Select<UploadSession>()
            .Where(x => x.Id > afterId && x.ExpireTime < cutoff &&
                (x.Status == "InProgress" || x.Status == "Expired" || x.Status == "Aborting"))
            .OrderBy(x => x.Id).Limit(limit)
            .ToListAsync(x => new UploadSession { Id = x.Id, SessionKey = x.SessionKey }, ct);
}
