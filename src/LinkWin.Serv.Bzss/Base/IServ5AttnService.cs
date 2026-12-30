using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServ5AttnService : IService
{
    Task<Serv5AttnDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<Serv5AttnDto>> PageAsync(Serv5AttnQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(Serv5AttnCreateDto dto);
    Task UpdateAsync(int id, Serv5AttnUpdateDto dto);
    Task DeleteAsync(int id);
}
