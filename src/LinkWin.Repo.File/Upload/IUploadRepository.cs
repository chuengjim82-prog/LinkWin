using LinkWin.Ent.File;

namespace LinkWin.Repo.File;

public interface IUploadRepository
{
    Task<int> InsertAsync(UploadSession session);
    Task<UploadSession?> GetSessionAsync(string key, CancellationToken ct);
    Task<UploadChunk?> GetPartAsync(int sessionId, int partNumber, CancellationToken ct);
    Task<List<int>> PartNumbersAsync(int sessionId, CancellationToken ct);
    Task<List<UploadChunk>> PartsAsync(int sessionId, CancellationToken ct);
    Task<FileForm?> CompletedFileAsync(UploadSession session, CancellationToken ct);
    Task<T> WithUploadLockAsync<T>(string sessionKey, Func<Task<T>> action, CancellationToken ct);
    Task MarkCompletingAsync(UploadSession session);
    Task MarkAbortingAsync(UploadSession session);
    Task CommitUploadAsync(UploadSession session, FileForm file);
    Task CommitPartAsync(UploadSession session, UploadChunk part);
    Task CommitAbortAsync(UploadSession session);
    Task<List<UploadSession>> ExpiredUploadsAsync(DateTime cutoff, int afterId, int limit, CancellationToken ct);
}
