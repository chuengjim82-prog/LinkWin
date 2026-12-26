using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public interface IServ5StatusService : IService
{
    Task<Serv5StatusDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<Serv5StatusDto>> PageAsync(Serv5StatusQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(Serv5StatusCreateDto dto);
    Task UpdateAsync(int id, Serv5StatusUpdateDto dto);
    Task DeleteAsync(int id);
}
