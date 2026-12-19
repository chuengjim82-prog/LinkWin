using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface ICrudInfoService : IService
{
    Task<CrudInfoDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<CrudInfoDto>> PageAsync(CrudInfoQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(CrudInfoCreateDto dto);
    Task UpdateAsync(long id, CrudInfoUpdateDto dto);
    Task DeleteAsync(long id);
}
