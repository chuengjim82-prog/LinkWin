using LinkWin.Core.Dtos;
using LinkWin.Ent.File;

namespace LinkWin.Repo.File;

public sealed partial class FileRepository
{
    public Task<T> WithDeleteLockAsync<T>(long fileId, Func<Task<T>> action, CancellationToken ct) =>
        FileOperationLock.RunAsync(Db, $"LinkWin.FileDelete.{fileId}", action, ct);

    public Task<FileDeleteTask?> GetDeleteTaskAsync(long fileId, CancellationToken ct) =>
        Db.Select<FileDeleteTask>().Where(x => x.FileId == fileId).FirstAsync(ct)!;

    public Task<bool> IsDeletedAsync(long id, CancellationToken ct) =>
        Db.Select<FileForm>().Where(x => x.Id == id && x.IsDeleted == true).AnyAsync(ct);

    public Task<List<long>> DueDeletesAsync(DateTime now, int limit, CancellationToken ct) =>
        Db.Select<FileDeleteTask>().Where(t => t.NextAttemptUtc <= now)
            .OrderBy(t => t.NextAttemptUtc).OrderBy(t => t.FileId)
            .Limit(limit).ToListAsync(t => t.FileId, ct);

    public Task<int> BindAvatarDeleteRouteAsync(long fileId, string routeHash, CancellationToken ct) =>
        Db.Update<FileDeleteTask>().Where(t => t.FileId == fileId && t.RouteHash == UserAvatar.PendingDeleteRoute)
            .Set(t => t.RouteHash, routeHash).ExecuteAffrowsAsync(ct);

    public Task<int> FinishDeleteAsync(long fileId) =>
        Db.Delete<FileDeleteTask>().Where(x => x.FileId == fileId).ExecuteAffrowsAsync();

    public Task<int> RetryDeleteAsync(FileDeleteTask task, string reason)
    {
        var minutes = Math.Min(60, 1 << Math.Min(task.Attempts, 6));
        var next = DateTime.UtcNow.AddMinutes(minutes);
        return Db.Update<FileDeleteTask>().Where(x => x.FileId == task.FileId)
            .Set(x => x.Attempts, task.Attempts + 1)
            .Set(x => x.NextAttemptUtc, next)
            .Set(x => x.LastError, reason)
            .ExecuteAffrowsAsync();
    }
}
