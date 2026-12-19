using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface ICrudMenuService : IService
{
    Task<CrudMenuDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<CrudMenuDto>> PageAsync(CrudMenuQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(CrudMenuCreateDto dto);
    Task UpdateAsync(long id, CrudMenuUpdateDto dto);
    Task DeleteAsync(long id);
}
