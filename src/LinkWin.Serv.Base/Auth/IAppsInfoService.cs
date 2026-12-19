using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface IAppsInfoService : IService
{
    Task<AppsInfoDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<AppsInfoDto>> PageAsync(AppsInfoQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(AppsInfoCreateDto dto);
    Task UpdateAsync(long id, AppsInfoUpdateDto dto);
    Task DeleteAsync(long id);
}
