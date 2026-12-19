using LinkWin.Service;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Serv.Base.Base;

public partial interface ICityService : IService
{
    Task<CityDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<CityDto>> PageAsync(CityQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(CityCreateDto dto);
    Task UpdateAsync(long id, CityUpdateDto dto);
    Task DeleteAsync(long id);
}
