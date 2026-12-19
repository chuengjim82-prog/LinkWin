using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface ICrudRoleUserService : IService
{
    Task<CrudRoleUserDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<CrudRoleUserDto>> PageAsync(CrudRoleUserQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(CrudRoleUserCreateDto dto);
    Task UpdateAsync(int id, CrudRoleUserUpdateDto dto);
    Task DeleteAsync(int id);
}
