using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface ICrudRoleService : IService
{
    Task<CrudRoleDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<CrudRoleDto>> PageAsync(CrudRoleQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(CrudRoleCreateDto dto);
    Task UpdateAsync(int id, CrudRoleUpdateDto dto);
    Task DeleteAsync(int id);
}
