using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface ICrudItemService : IService
{
    Task<CrudItemDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<CrudItemDto>> PageAsync(CrudItemQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(CrudItemCreateDto dto);
    Task UpdateAsync(int id, CrudItemUpdateDto dto);
    Task DeleteAsync(int id);
}
