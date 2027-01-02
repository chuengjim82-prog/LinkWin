using System.Data.Common;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IPodPortRepository : IDataNameRepository<PodPort>
{
    Task<PodPort?> GetAsync(int id, CancellationToken ct = default);
    Task<Dictionary<int, int>> CityNameIdsAsync(int[] cityIds, CancellationToken ct);
    Task<(long total, List<PodPort> items)> PageAsync(int page, int size, string? keyword,
        int? countryId, CancellationToken ct = default);
    Task ValidateReferencesAsync(PodPort row, DbTransaction tx);
}
