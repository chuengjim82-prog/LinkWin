using LinkWin.Serv.Base.Abstractions;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface ICrudRoleService : IService
{
    Task<CrudRoleDto?> GetAsync(long id);
    Task<PagedResult<CrudRoleDto>> PageAsync(CrudRoleQueryDto q);
    Task<long> CreateAsync(CrudRoleCreateDto dto);
    Task UpdateAsync(long id, CrudRoleUpdateDto dto);
    Task DeleteAsync(long id);
}
