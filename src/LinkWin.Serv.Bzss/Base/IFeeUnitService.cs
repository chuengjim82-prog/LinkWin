using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IFeeUnitService : IService
{
    Task<FeeUnitDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<FeeUnitDto>> PageAsync(FeeUnitQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(FeeUnitCreateDto dto);
    Task UpdateAsync(long id, FeeUnitUpdateDto dto);
    Task DeleteAsync(long id);
}
