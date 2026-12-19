using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServ4ItemService : IService
{
    Task<Serv4ItemDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<Serv4ItemDto>> PageAsync(Serv4ItemQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(Serv4ItemCreateDto dto);
    Task UpdateAsync(long id, Serv4ItemUpdateDto dto);
    Task DeleteAsync(long id);
}
