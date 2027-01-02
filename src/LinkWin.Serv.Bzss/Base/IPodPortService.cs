using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IPodPortService : IService
{
    Task<PodPortDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<PodPortDto>> PageAsync(PodPortQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(PodPortCreateDto dto);
    Task UpdateAsync(int id, PodPortUpdateDto dto);
    Task DeleteAsync(int id);
}
