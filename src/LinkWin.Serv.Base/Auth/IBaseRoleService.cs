using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface IBaseRoleService : IService
{
    Task<BaseRoleDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<BaseRoleDto>> PageAsync(BaseRoleQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(BaseRoleCreateDto dto);
    Task UpdateAsync(int id, BaseRoleUpdateDto dto);
    Task DeleteAsync(int id);
}
