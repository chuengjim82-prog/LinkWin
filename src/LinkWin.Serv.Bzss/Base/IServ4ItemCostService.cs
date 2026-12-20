using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServ4ItemCostService : IService
{
    Task<int[]> CreateBatchAsync(Serv4ItemCostBatchCreateDto dto);
    Task<Serv4ItemCostDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<Serv4ItemCostDto>> PageAsync(Serv4ItemCostQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(Serv4ItemCostCreateDto dto);
    Task UpdateAsync(int id, Serv4ItemCostUpdateDto dto);
    Task DeleteAsync(int id);
}
