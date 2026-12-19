using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServ3NameViewService : IService
{
    Task<Serv3NameViewDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<Serv3NameViewDto>> PageAsync(PagedQuery q, CancellationToken ct = default);
}
