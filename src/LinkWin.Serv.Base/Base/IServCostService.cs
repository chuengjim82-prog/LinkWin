using LinkWin.Service;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Serv.Base.Base;

public partial interface IServCostService : IService
{
    Task<ServCostDto?> GetAsync(long id);
    Task<PagedResult<ServCostDto>> PageAsync(ServCostQueryDto q);
    Task<long> CreateAsync(ServCostCreateDto dto);
    Task UpdateAsync(long id, ServCostUpdateDto dto);
    Task DeleteAsync(long id);
}
