using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServTypeService : IService
{
    Task<ServTypeDto?> GetAsync(long id);
    Task<PagedResult<ServTypeDto>> PageAsync(ServTypeQueryDto q);
    Task<long> CreateAsync(ServTypeCreateDto dto);
    Task UpdateAsync(long id, ServTypeUpdateDto dto);
    Task DeleteAsync(long id);
}
