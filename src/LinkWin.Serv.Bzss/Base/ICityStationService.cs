using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface ICityStationService : IService
{
    Task<CityStationDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<CityStationDto>> PageAsync(CityStationQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(CityStationCreateDto dto);
    Task UpdateAsync(int id, CityStationUpdateDto dto);
    Task DeleteAsync(int id);
}
