using LinkWin.Service;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Serv.Base.Base;

public partial interface ICountryService : IService
{
    Task<CountryDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<CountryDto>> PageAsync(CountryQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(CountryCreateDto dto);
    Task UpdateAsync(long id, CountryUpdateDto dto);
    Task DeleteAsync(long id);
}
