using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServ4ItemAttnService : IService
{
    Task<Serv4ItemAttnDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<Serv4ItemAttnDto>> PageAsync(Serv4ItemAttnQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(Serv4ItemAttnCreateDto dto);
    Task UpdateAsync(int id, Serv4ItemAttnUpdateDto dto);
    Task DeleteAsync(int id);
}
