using LinkWin.Serv.Base.Abstractions;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface ICountryService : IService
{
    Task<CountryDto?> GetAsync(long id);
    Task<PagedResult<CountryDto>> PageAsync(CountryQueryDto q);
    Task<long> CreateAsync(CountryCreateDto dto);
    Task UpdateAsync(long id, CountryUpdateDto dto);
    Task DeleteAsync(long id);
}
