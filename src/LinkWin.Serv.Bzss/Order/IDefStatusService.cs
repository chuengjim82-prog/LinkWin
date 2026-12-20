using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Order;

namespace LinkWin.Serv.Bzss.Order;

public interface IDefStatusService : IService
{
    Task<DefStatusDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<DefStatusDto>> PageAsync(DefStatusQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(DefStatusCreateDto dto);
    Task UpdateAsync(int id, DefStatusUpdateDto dto);
    Task DeleteAsync(int id);
}
