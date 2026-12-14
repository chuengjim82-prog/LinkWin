using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServTypeViewService : IService
{
    Task<ServTypeViewDto?> GetAsync(long id);
    Task<PagedResult<ServTypeViewDto>> PageAsync(PagedQuery q);
}
