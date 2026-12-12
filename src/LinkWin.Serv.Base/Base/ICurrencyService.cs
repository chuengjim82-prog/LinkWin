using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Serv.Base.Base;

public partial interface ICurrencyService : IService
{
    Task<CurrencyDto?> GetAsync(long id);
    Task<PagedResult<CurrencyDto>> PageAsync(CurrencyQueryDto q);
    Task<long> CreateAsync(CurrencyCreateDto dto);
    Task UpdateAsync(long id, CurrencyUpdateDto dto);
    Task DeleteAsync(long id);
}
