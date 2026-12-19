using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface IAppsInfoService : IService
{
    Task<AppsInfoDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<AppsInfoDto>> PageAsync(AppsInfoQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(AppsInfoCreateDto dto);
    Task UpdateAsync(int id, AppsInfoUpdateDto dto);
    Task DeleteAsync(int id);
}
