using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServ4ItemCostViewService : IService
{
    Task<Serv4ItemCostViewDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<Serv4ItemCostViewDto>> PageAsync(Serv4ItemCostQueryDto q, CancellationToken ct = default);
}
