using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface IAppsInfoService : IService
{
    Task<AppsInfoDto?> GetAsync(long id);
    Task<PagedResult<AppsInfoDto>> PageAsync(AppsInfoQueryDto q);
    Task<long> CreateAsync(AppsInfoCreateDto dto);
    Task UpdateAsync(long id, AppsInfoUpdateDto dto);
    Task DeleteAsync(long id);
}
