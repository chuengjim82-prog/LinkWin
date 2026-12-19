using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsCg;

namespace LinkWin.Serv.Bzss.FinsCg;

public partial interface IBjInfoService : IService
{
    Task<BjInfoDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<BjInfoDto>> PageAsync(BjInfoQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(BjInfoCreateDto dto);
    Task UpdateAsync(long id, BjInfoUpdateDto dto);
    Task DeleteAsync(long id);
}
