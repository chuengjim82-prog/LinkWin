using LinkWin.Core.Dtos;
using LinkWin.Ent.File;

namespace LinkWin.Repo.File;

public interface IFileRepository
{
    Task<(long Total, List<(FormFileVw File, Bucket? Bucket)> Items)> PageAsync(
        PagedQuery query, int? bucketId, CancellationToken ct);
    Task<FormFileVw?> GetViewAsync(long id, CancellationToken ct);
    Task<FileForm?> GetAsync(long id, CancellationToken ct);
    Task<FileForm?> GetIncludingDeletedAsync(long id, CancellationToken ct = default);
    Task<long> InsertAsync(FileForm entity);
    Task UpdateAsync(FileForm entity);
    Task<int> DeleteAsync(long id);
    Task MarkDeletedAsync(FileForm file, int? userId, string? userNic, FileDeleteTask? task);
    Task<T> WithDeleteLockAsync<T>(long fileId, Func<Task<T>> action, CancellationToken ct);
    Task<bool> IsDeletedAsync(long id, CancellationToken ct);
    Task<FileDeleteTask?> GetDeleteTaskAsync(long fileId, CancellationToken ct);
    Task<List<long>> DueDeletesAsync(DateTime now, int limit, CancellationToken ct);
    Task<int> BindAvatarDeleteRouteAsync(long fileId, string routeHash, CancellationToken ct);
    Task<int> FinishDeleteAsync(long fileId);
    Task<int> RetryDeleteAsync(FileDeleteTask task, string reason);
}
