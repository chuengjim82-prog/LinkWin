using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsCg;

namespace LinkWin.Serv.Bzss.FinsCg;

public partial interface IBjInfoService : IService
{
    Task<BjInfoDto?> GetAsync(long id);
    Task<PagedResult<BjInfoDto>> PageAsync(BjInfoQueryDto q);
    Task<long> CreateAsync(BjInfoCreateDto dto);
    Task UpdateAsync(long id, BjInfoUpdateDto dto);
    Task DeleteAsync(long id);
}
