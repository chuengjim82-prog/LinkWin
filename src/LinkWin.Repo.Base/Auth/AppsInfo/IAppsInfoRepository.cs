using LinkWin.Ent.Base.Auth;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Base.Auth;

public partial interface IAppsInfoRepository : IDataNameRepository<AppsInfo>
{
    Task<AppsInfo?> GetAsync(int id, CancellationToken ct = default);
    Task<AppsInfo?> GetByCodeAsync(string appsCode, CancellationToken ct = default);
    Task<(long total, List<AppsInfo> items)> PageAsync(int page, int size, string? keyword, bool all = false, CancellationToken ct = default);
}
