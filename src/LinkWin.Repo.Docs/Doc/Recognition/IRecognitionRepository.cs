using LinkWin.Ent.Docs.Doc;

namespace LinkWin.Repo.Docs.Doc;

public interface IRecognitionRepository
{
    Task<Recognition?> GetAsync(int appId, int userId, int id, CancellationToken ct);
    Task<Recognition?> LatestAsync(int appId, int userId, string source, int businessId, int attachmentId, CancellationToken ct, int? successFileId = null);
    Task<Recognition?> FindActiveAsync(int appId, string source, int businessId, int attachmentId, CancellationToken ct);
    Task InvalidateAsync(Recognition previous, CancellationToken ct);
    Task<int> ApplyAsync(Recognition row, string json, CancellationToken ct);
    Task<int> EnqueueAsync(Recognition row, CancellationToken ct);
}
