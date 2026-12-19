using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServ4ItemService : IService
{
    Task<Serv4ItemDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<Serv4ItemDto>> PageAsync(Serv4ItemQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(Serv4ItemCreateDto dto);
    Task UpdateAsync(int id, Serv4ItemUpdateDto dto);
    Task DeleteAsync(int id);
}
