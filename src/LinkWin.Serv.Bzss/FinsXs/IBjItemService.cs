using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsXs;

namespace LinkWin.Serv.Bzss.FinsXs;

public partial interface IBjItemService : IService
{
    Task<BjItemDto?> GetAsync(long id);
    Task<PagedResult<BjItemDto>> PageAsync(BjItemQueryDto q);
    Task<long> CreateAsync(BjItemCreateDto dto);
    Task UpdateAsync(long id, BjItemUpdateDto dto);
    Task DeleteAsync(long id);
}
