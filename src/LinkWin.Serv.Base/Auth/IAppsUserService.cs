using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface IAppsUserService : IService
{
    Task<AppsUserDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<AppsUserDto>> PageAsync(AppsUserQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(AppsUserCreateDto dto);
    Task UpdateAsync(long id, AppsUserUpdateDto dto);
    Task DeleteAsync(long id);
}
