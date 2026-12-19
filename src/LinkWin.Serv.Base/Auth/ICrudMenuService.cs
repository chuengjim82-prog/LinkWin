using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface ICrudMenuService : IService
{
    Task<CrudMenuDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<CrudMenuDto>> PageAsync(CrudMenuQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(CrudMenuCreateDto dto);
    Task UpdateAsync(int id, CrudMenuUpdateDto dto);
    Task DeleteAsync(int id);
}
