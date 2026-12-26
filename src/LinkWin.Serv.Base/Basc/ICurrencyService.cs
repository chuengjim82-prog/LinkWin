using LinkWin.Service;
using LinkWin.Dtos.Base.Basc;

namespace LinkWin.Serv.Base.Basc;

public partial interface ICurrencyService : IService
{
    Task<CurrencyDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<CurrencyDto>> PageAsync(CurrencyQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(CurrencyCreateDto dto);
    Task UpdateAsync(int id, CurrencyUpdateDto dto);
    Task DeleteAsync(int id);
}
