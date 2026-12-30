using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public interface IServ6StatusService : IService
{
    Task<Serv6StatusDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<Serv6StatusDto>> PageAsync(Serv6StatusQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(Serv6StatusCreateDto dto);
    Task UpdateAsync(int id, Serv6StatusUpdateDto dto);
    Task DeleteAsync(int id);
}
