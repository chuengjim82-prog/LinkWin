using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IFeeItemService : IService
{
    Task<FeeItemDto?> GetAsync(long id);
    Task<PagedResult<FeeItemDto>> PageAsync(FeeItemQueryDto q);
    Task<long> CreateAsync(FeeItemCreateDto dto);
    Task UpdateAsync(long id, FeeItemUpdateDto dto);
    Task DeleteAsync(long id);
}
