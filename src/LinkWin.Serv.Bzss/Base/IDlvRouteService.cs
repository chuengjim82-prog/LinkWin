using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IDlvRouteService : IService
{
    Task<DlvRouteDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<DlvRouteDto>> PageAsync(DlvRouteQueryDto q, CancellationToken ct = default);
    Task<List<DlvRoutePortDto>> AvailablePortsAsync(int countryId, CancellationToken ct = default);
    Task<int> CreateAsync(DlvRouteCreateDto dto);
    Task UpdateAsync(int id, DlvRouteUpdateDto dto);
    Task DeleteAsync(int id);
}
