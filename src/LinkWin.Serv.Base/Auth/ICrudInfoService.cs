using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface ICrudInfoService : IService
{
    Task<CrudInfoDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<CrudInfoDto>> PageAsync(CrudInfoQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(CrudInfoCreateDto dto);
    Task UpdateAsync(int id, CrudInfoUpdateDto dto);
    Task DeleteAsync(int id);
}
