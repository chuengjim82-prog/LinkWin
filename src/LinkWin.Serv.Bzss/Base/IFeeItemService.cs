using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IFeeItemService : IService
{
    Task<FeeItemDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<FeeItemDto>> PageAsync(FeeItemQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(FeeItemCreateDto dto);
    Task UpdateAsync(int id, FeeItemUpdateDto dto);
    Task DeleteAsync(int id);
}
