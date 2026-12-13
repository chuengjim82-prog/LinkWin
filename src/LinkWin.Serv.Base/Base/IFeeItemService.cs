using LinkWin.Service;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Serv.Base.Base;

public partial interface IFeeItemService : IService
{
    Task<FeeItemDto?> GetAsync(long id);
    Task<PagedResult<FeeItemDto>> PageAsync(FeeItemQueryDto q);
    Task<long> CreateAsync(FeeItemCreateDto dto);
    Task UpdateAsync(long id, FeeItemUpdateDto dto);
    Task DeleteAsync(long id);
}
