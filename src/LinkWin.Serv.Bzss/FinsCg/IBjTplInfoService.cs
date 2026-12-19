using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsCg;

namespace LinkWin.Serv.Bzss.FinsCg;

public partial interface IBjTplInfoService : IService
{
    Task<BjTplInfoDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<BjTplInfoDto>> PageAsync(BjTplInfoQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(BjTplInfoCreateDto dto);
    Task UpdateAsync(int id, BjTplInfoUpdateDto dto);
    Task DeleteAsync(int id);
}
