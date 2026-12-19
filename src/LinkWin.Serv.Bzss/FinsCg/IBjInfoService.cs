using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsCg;

namespace LinkWin.Serv.Bzss.FinsCg;

public partial interface IBjInfoService : IService
{
    Task<BjInfoDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<BjInfoDto>> PageAsync(BjInfoQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(BjInfoCreateDto dto);
    Task UpdateAsync(int id, BjInfoUpdateDto dto);
    Task DeleteAsync(int id);
}
