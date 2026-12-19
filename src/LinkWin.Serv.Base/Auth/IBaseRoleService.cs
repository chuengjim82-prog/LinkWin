using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface IBaseRoleService : IService
{
    Task<BaseRoleDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<BaseRoleDto>> PageAsync(BaseRoleQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(BaseRoleCreateDto dto);
    Task UpdateAsync(long id, BaseRoleUpdateDto dto);
    Task DeleteAsync(long id);
}
