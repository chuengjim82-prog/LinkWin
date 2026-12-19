using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsXs;

namespace LinkWin.Serv.Bzss.FinsXs;

public partial interface IBjTplInfoService : IService
{
    Task<BjTplInfoDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<BjTplInfoDto>> PageAsync(BjTplInfoQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(BjTplInfoCreateDto dto);
    Task UpdateAsync(long id, BjTplInfoUpdateDto dto);
    Task DeleteAsync(long id);
}
