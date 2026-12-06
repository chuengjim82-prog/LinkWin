using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface ICrudRoleUserService : IService
{
    Task<CrudRoleUserDto?> GetAsync(long id);
    Task<PagedResult<CrudRoleUserDto>> PageAsync(CrudRoleUserQueryDto q);
    Task<long> CreateAsync(CrudRoleUserCreateDto dto);
    Task UpdateAsync(long id, CrudRoleUserUpdateDto dto);
    Task DeleteAsync(long id);
}
