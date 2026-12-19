using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface ICrudRoleService : IService
{
    Task<CrudRoleDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<CrudRoleDto>> PageAsync(CrudRoleQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(CrudRoleCreateDto dto);
    Task UpdateAsync(long id, CrudRoleUpdateDto dto);
    Task DeleteAsync(long id);
}
