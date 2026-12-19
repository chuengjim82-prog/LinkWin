using LinkWin.Service;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Serv.Base.Base;

public partial interface ICountryService : IService
{
    Task<CountryDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<CountryDto>> PageAsync(CountryQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(CountryCreateDto dto);
    Task UpdateAsync(int id, CountryUpdateDto dto);
    Task DeleteAsync(int id);
}
