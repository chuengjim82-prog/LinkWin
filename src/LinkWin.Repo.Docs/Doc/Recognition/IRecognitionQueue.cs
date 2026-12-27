using LinkWin.Ent.Docs.Doc;

namespace LinkWin.Repo.Docs.Doc;

public interface IRecognitionQueue
{
    Task<Recognition?> ClaimAsync(CancellationToken ct);
    Task<bool> FinishAsync(Recognition row, int retryDelay, CancellationToken ct);
}
