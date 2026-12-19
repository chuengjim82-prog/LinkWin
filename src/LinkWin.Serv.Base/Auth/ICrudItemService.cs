using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface ICrudItemService : IService
{
    Task<CrudItemDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<CrudItemDto>> PageAsync(CrudItemQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(CrudItemCreateDto dto);
    Task UpdateAsync(long id, CrudItemUpdateDto dto);
    Task DeleteAsync(long id);
}
