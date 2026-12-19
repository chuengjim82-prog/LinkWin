using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface ICrudRoleCrudService : IService
{
    Task<CrudRoleCrudDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<CrudRoleCrudDto>> PageAsync(CrudRoleCrudQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(CrudRoleCrudCreateDto dto);
    Task UpdateAsync(int id, CrudRoleCrudUpdateDto dto);
    Task DeleteAsync(int id);
}
