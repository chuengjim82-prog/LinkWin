using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServ4ItemStatusViewService : IService
{
    Task<Serv4ItemStatusViewDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<Serv4ItemStatusViewDto>> PageAsync(Serv4ItemStatusQueryDto q, CancellationToken ct = default);
}
