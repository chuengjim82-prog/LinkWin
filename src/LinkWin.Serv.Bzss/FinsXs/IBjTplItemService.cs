using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsXs;

namespace LinkWin.Serv.Bzss.FinsXs;

public partial interface IBjTplItemService : IService
{
    Task<BjTplItemDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<BjTplItemDto>> PageAsync(BjTplItemQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(BjTplItemCreateDto dto);
    Task UpdateAsync(long id, BjTplItemUpdateDto dto);
    Task DeleteAsync(long id);
}
