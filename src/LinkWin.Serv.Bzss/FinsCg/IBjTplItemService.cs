using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsCg;

namespace LinkWin.Serv.Bzss.FinsCg;

public partial interface IBjTplItemService : IService
{
    Task<BjTplItemDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<BjTplItemDto>> PageAsync(BjTplItemQueryDto q, CancellationToken ct = default);
    Task<List<BjTplItemDto>> CreateBatchAsync(List<BjTplItemCreateDto> input);
    Task<int> CreateAsync(BjTplItemCreateDto dto);
    Task UpdateAsync(int id, BjTplItemUpdateDto dto);
    Task DeleteAsync(int id);
}
