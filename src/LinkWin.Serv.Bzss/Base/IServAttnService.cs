using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServAttnService : IService
{
    Task<ServAttnDto?> GetAsync(long id);
    Task<PagedResult<ServAttnDto>> PageAsync(ServAttnQueryDto q);
    Task<long> CreateAsync(ServAttnCreateDto dto);
    Task UpdateAsync(long id, ServAttnUpdateDto dto);
    Task DeleteAsync(long id);
}
