using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface ICrudRoleUserService : IService
{
    Task<CrudRoleUserDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<CrudRoleUserDto>> PageAsync(CrudRoleUserQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(CrudRoleUserCreateDto dto);
    Task UpdateAsync(long id, CrudRoleUserUpdateDto dto);
    Task DeleteAsync(long id);
}
