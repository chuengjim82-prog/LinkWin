using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IFeeItemXService : IService
{
    Task<int[]> CreateBatchAsync(FeeItemXBatchCreateDto dto);
    Task<FeeItemXDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<FeeItemXDto>> PageAsync(FeeItemXQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(FeeItemXCreateDto dto);
    Task UpdateAsync(int id, FeeItemXUpdateDto dto);
    Task DeleteAsync(int id);
}
