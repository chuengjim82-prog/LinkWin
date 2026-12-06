using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface IAppsUserService : IService
{
    Task<AppsUserDto?> GetAsync(long id);
    Task<PagedResult<AppsUserDto>> PageAsync(AppsUserQueryDto q);
    Task<long> CreateAsync(AppsUserCreateDto dto);
    Task UpdateAsync(long id, AppsUserUpdateDto dto);
    Task DeleteAsync(long id);
}
