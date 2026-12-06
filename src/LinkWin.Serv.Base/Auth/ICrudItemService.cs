using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface ICrudItemService : IService
{
    Task<CrudItemDto?> GetAsync(long id);
    Task<PagedResult<CrudItemDto>> PageAsync(CrudItemQueryDto q);
    Task<long> CreateAsync(CrudItemCreateDto dto);
    Task UpdateAsync(long id, CrudItemUpdateDto dto);
    Task DeleteAsync(long id);
}
