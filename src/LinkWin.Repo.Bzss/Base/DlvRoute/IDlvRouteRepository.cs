using System.Data.Common;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IDlvRouteRepository : IDataNameRepository<DlvRoute>
{
    Task<DlvRoute?> GetAsync(int id, CancellationToken ct = default);
    Task<List<DlvRoutePortDto>> AvailablePortsAsync(int countryId, CancellationToken ct);
    Task<List<DlvRoutePortDto>> RoutePortsAsync(int[] ids, CancellationToken ct);
    Task<(long total, List<DlvRoute> items)> PageAsync(int page, int size, string? keyword,
        int? countryId, CancellationToken ct = default);
    Task ValidateReferencesAsync(DlvRoute row, DbTransaction tx);
    Task CheckStationsAsync(int id, DbTransaction tx);
}
