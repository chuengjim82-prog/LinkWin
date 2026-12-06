using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface ICurrencyService : IService
{
    Task<CurrencyDto?> GetAsync(long id);
    Task<PagedResult<CurrencyDto>> PageAsync(CurrencyQueryDto q);
    Task<long> CreateAsync(CurrencyCreateDto dto);
    Task UpdateAsync(long id, CurrencyUpdateDto dto);
    Task DeleteAsync(long id);
}
