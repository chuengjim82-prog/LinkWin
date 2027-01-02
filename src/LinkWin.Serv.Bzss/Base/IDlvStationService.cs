using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IDlvStationService : IService
{
    Task<DlvStationDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<DlvStationDto>> PageAsync(DlvStationQueryDto q, CancellationToken ct = default);
    Task<List<DlvStationOptionDto>> RoutesAsync(CancellationToken ct = default);
    Task<List<DlvStationOptionDto>> StationsAsync(int dlvRouteId, CancellationToken ct = default);
    Task<List<DlvPriceOptionDto>> PricingOptionsAsync(CancellationToken ct);
    Task<int> CreateAsync(DlvStationCreateDto dto);
    Task UpdateAsync(int id, DlvStationUpdateDto dto);
    Task DeleteAsync(int id);
}
