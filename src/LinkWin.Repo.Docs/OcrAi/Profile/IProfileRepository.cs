using LinkWin.Dtos.Docs.OcrAi;

namespace LinkWin.Repo.Docs.OcrAi;

public interface IProfileRepository
{
    Task<string?> CompletedBill(int id, CancellationToken ct);
    Task<List<ProfileDto>> CarrierProfiles(CancellationToken ct);
    Task<AdminPage<ProfileDto>> List(AdminQuery query, CancellationToken ct);
    Task<List<ProfileDto>> Available(string action, CancellationToken ct);
    Task<ProfileDto?> Get(int id, CancellationToken ct);
    Task<int> Publish(int? id, ProfileDto profile, int userId, string? nick, CancellationToken ct);
}
