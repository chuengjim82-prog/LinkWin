using LinkWin.Ent.Docs.OcrAi;

namespace LinkWin.Repo.Docs.OcrAi;

public interface IAiUsageRepository
{
    Task<AiModel?> ResolveAsync(string code, CancellationToken ct);
    Task<AiModel?> FindAsync(string provider, string model, CancellationToken ct);
    Task<List<AiModelPrice>> PricesAsync(int modelId, CancellationToken ct);
    Task<int> StartAsync(AiUsage usage, CancellationToken ct);
    Task FinishAsync(AiUsage usage, CancellationToken ct);
}
