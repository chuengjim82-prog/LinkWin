using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IFeeUnitService : IService
{
    Task<FeeUnitDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<FeeUnitDto>> PageAsync(FeeUnitQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(FeeUnitCreateDto dto);
    Task UpdateAsync(int id, FeeUnitUpdateDto dto);
    Task DeleteAsync(int id);
}
