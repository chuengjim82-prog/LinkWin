using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface IBaseRoleService : IService
{
    Task<BaseRoleDto?> GetAsync(long id);
    Task<PagedResult<BaseRoleDto>> PageAsync(BaseRoleQueryDto q);
    Task<long> CreateAsync(BaseRoleCreateDto dto);
    Task UpdateAsync(long id, BaseRoleUpdateDto dto);
    Task DeleteAsync(long id);
}
