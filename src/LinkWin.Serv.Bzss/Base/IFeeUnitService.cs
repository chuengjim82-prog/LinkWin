using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IFeeUnitService : IService
{
    Task<FeeUnitDto?> GetAsync(long id);
    Task<PagedResult<FeeUnitDto>> PageAsync(FeeUnitQueryDto q);
    Task<long> CreateAsync(FeeUnitCreateDto dto);
    Task UpdateAsync(long id, FeeUnitUpdateDto dto);
    Task DeleteAsync(long id);
}
