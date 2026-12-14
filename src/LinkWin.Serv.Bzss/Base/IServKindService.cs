using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServKindService : IService
{
    Task<ServKindDto?> GetAsync(long id);
    Task<PagedResult<ServKindDto>> PageAsync(ServKindQueryDto q);
    Task<long> CreateAsync(ServKindCreateDto dto);
    Task UpdateAsync(long id, ServKindUpdateDto dto);
    Task DeleteAsync(long id);
}
