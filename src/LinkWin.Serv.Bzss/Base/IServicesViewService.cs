using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServicesViewService : IService
{
    Task<ServicesViewDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<ServicesViewDto>> PageAsync(ServicesQueryDto q, CancellationToken ct = default);
}
