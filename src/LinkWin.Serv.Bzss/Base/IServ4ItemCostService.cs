using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServ4ItemCostService : IService
{
    Task<Serv4ItemCostDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<Serv4ItemCostDto>> PageAsync(Serv4ItemCostQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(Serv4ItemCostCreateDto dto);
    Task UpdateAsync(long id, Serv4ItemCostUpdateDto dto);
    Task DeleteAsync(long id);
}
