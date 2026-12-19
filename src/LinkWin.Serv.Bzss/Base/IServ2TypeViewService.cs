using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServ2TypeViewService : IService
{
    Task<Serv2TypeViewDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<Serv2TypeViewDto>> PageAsync(PagedQuery q, CancellationToken ct = default);
}
