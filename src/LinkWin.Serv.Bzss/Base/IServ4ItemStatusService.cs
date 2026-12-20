using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServ4ItemStatusService : IService
{
    Task<Serv4ItemStatusDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<Serv4ItemStatusDto>> PageAsync(Serv4ItemStatusQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(Serv4ItemStatusCreateDto dto);
    Task UpdateAsync(int id, Serv4ItemStatusUpdateDto dto);
    Task DeleteAsync(int id);
}
