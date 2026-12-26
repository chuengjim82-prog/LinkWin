using LinkWin.Service;
using LinkWin.Dtos.Base.Basc;

namespace LinkWin.Serv.Base.Basc;

public partial interface ICityService : IService
{
    Task<CityDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<CityDto>> PageAsync(CityQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(CityCreateDto dto);
    Task UpdateAsync(int id, CityUpdateDto dto);
    Task DeleteAsync(int id);
}
