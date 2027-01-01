using LinkWin.Core.Dtos;
using LinkWin.Ent.File;

namespace LinkWin.Repo.File;

public interface IFileRepository
{
    Task<(long Total, List<(FormFileVw File, Bucket? Bucket)> Items)> PageAsync(
        PagedQuery query, int? bucketId, CancellationToken ct);
    Task<FormFileVw?> GetViewAsync(int id, CancellationToken ct);
    Task<FileForm?> GetAsync(int id, CancellationToken ct);
    Task<FileForm?> GetIncludingDeletedAsync(int id, CancellationToken ct = default);
    Task<int> InsertAsync(FileForm entity);
    Task UpdateAsync(FileForm entity);
    Task<int> DeleteAsync(int id);
    Task MarkDeletedAsync(FileForm file, int? userId, string? userNic, FileDeleteTask? task);
    Task<T> WithDeleteLockAsync<T>(int fileId, Func<Task<T>> action, CancellationToken ct);
    Task<bool> IsDeletedAsync(int id, CancellationToken ct);
    Task<FileDeleteTask?> GetDeleteTaskAsync(int fileId, CancellationToken ct);
    Task<List<int>> DueDeletesAsync(DateTime now, int limit, CancellationToken ct);
    Task<int> BindAvatarDeleteRouteAsync(int fileId, string routeHash, CancellationToken ct);
    Task<int> FinishDeleteAsync(int fileId);
    Task<int> RetryDeleteAsync(FileDeleteTask task, string reason);
}
