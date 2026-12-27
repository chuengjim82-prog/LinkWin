using LinkWin.Dtos.Docs.OcrAi;
using LinkWin.Ent.Docs.OcrAi;

namespace LinkWin.Repo.Docs.OcrAi;

public interface IOcrAiAdminRepository
{
    Task<AdminPage<ProviderDto>> Providers(AdminQuery query, CancellationToken ct);
    Task<List<ProviderDto>> ProviderOptions(CancellationToken ct);
    Task<AiProvider?> Provider(int id, CancellationToken ct);
    Task<int> SaveProvider(int? id, ProviderInput input, byte[]? cipher, CancellationToken ct);
    Task<AdminPage<AiModel>> Models(AdminQuery query, CancellationToken ct);
    Task<List<AiModel>> Options(CancellationToken ct);
    Task<AdminPage<PriceDto>> Prices(AdminQuery query, CancellationToken ct);
    Task<AdminPage<RecognitionAdminDto>> Records(AdminQuery query, CancellationToken ct);
    Task<RecognitionAdminDto?> Detail(int id, CancellationToken ct);
    Task<AdminPage<AiUsage>> Calls(AdminQuery query, (DateTime Start, DateTime End) period, CancellationToken ct);
    Task<List<UsageSummary>> Summary(AdminQuery query, (DateTime Start, DateTime End) period, CancellationToken ct);
    Task<int> SaveModel(int? id, ModelInput input, CancellationToken ct);
    Task<int> SavePrice(int? id, PriceInput input, CancellationToken ct);
    Task<int> DeletePrice(int id, byte[] version, CancellationToken ct);
}
