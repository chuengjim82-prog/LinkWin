using LinkWin.Dtos.Bzss.Base;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IDlvStationRepository : IRepository
{
    Task<DlvStation?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<DlvStation> items)> PageAsync(DlvStationQueryDto query, CancellationToken ct = default);
    Task<List<DlvStationOptionDto>> RoutesAsync(int[]? ids, CancellationToken ct);
    Task<List<DlvStationOptionDto>> StationsAsync(int dlvRouteId, CancellationToken ct);
    Task<List<DlvStationOptionDto>> StationNamesAsync(int[] ids, CancellationToken ct);
    Task<List<DlvStation>> PricingLinksAsync(CancellationToken ct);
    Task<int> SaveAsync(DlvStation row, DlvStation? before = null);
    Task<int> SoftDeleteAsync(int id);
}
