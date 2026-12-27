using LinkWin.Ent.Docs.OcrAi;
using LinkWin.Repository;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repo.Docs.OcrAi;

public sealed class AiUsageRepository([FromKeyedServices(DbKeys.Docs)] IFreeSql db) : IAiUsageRepository
{
    public async Task<AiModel?> ResolveAsync(string code, CancellationToken ct) =>
        await db.Select<AiModel>().Where(m => m.Code == code && m.IsEnabled && m.ProviderEnabled).FirstAsync(ct);

    public async Task<AiModel?> FindAsync(string provider, string model, CancellationToken ct) =>
        await db.Select<AiModel>().Where(m => m.Provider == provider && m.ModelName == model && m.IsEnabled && m.ProviderEnabled).FirstAsync(ct);

    public Task<List<AiModelPrice>> PricesAsync(int modelId, CancellationToken ct) =>
        db.Select<AiModelPrice>().Where(p => p.ModelId == modelId).ToListAsync(ct);

    public async Task<int> StartAsync(AiUsage usage, CancellationToken ct) =>
        checked((int)await db.Insert(usage).InsertColumns(u => new { u.AppId, u.RecognitionId, u.AttemptNo, u.AttnType,
            u.ModelId, u.Provider, u.ModelName, u.Currency }).ExecuteIdentityAsync(ct));

    public async Task FinishAsync(AiUsage usage, CancellationToken ct)
    {
        var count = await db.Update<AiUsage>().SetSource(usage)
            .UpdateColumns(u => new { u.InputTokens, u.OutputTokens, u.InputPrice, u.OutputPrice,
                u.InputAmount, u.OutputAmount, u.DurationMs, u.IsSuccess, u.ErrorCode, u.FinishedAt })
            .Where(u => u.FinishedAt == null).ExecuteAffrowsAsync(ct);
        if (count != 1) throw new InvalidOperationException("调用明细状态已变化");
    }
}
