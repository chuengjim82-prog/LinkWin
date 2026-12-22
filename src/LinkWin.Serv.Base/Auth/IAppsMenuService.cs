using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface IAppsMenuService : IService
{
    Task<AppsMenuDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<AppsMenuDto>> PageAsync(AppsMenuQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(AppsMenuCreateDto dto);
    Task UpdateAsync(int id, AppsMenuUpdateDto dto);
    Task DeleteAsync(int id);
}
