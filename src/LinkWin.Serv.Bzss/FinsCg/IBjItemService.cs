using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsCg;

namespace LinkWin.Serv.Bzss.FinsCg;

public partial interface IBjItemService : IService
{
    Task<BjItemDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<BjItemDto>> PageAsync(BjItemQueryDto q, CancellationToken ct = default);
    Task<List<BjItemDto>> CreateBatchAsync(List<BjItemCreateDto> input);
    Task<int> CreateAsync(BjItemCreateDto dto);
    Task UpdateAsync(int id, BjItemUpdateDto dto);
    Task DeleteAsync(int id);
}
