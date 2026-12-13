using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Serv.Base.Base;

public partial interface IServTypeViewService : IService
{
    Task<ServTypeViewDto?> GetAsync(long id);
    Task<PagedResult<ServTypeViewDto>> PageAsync(PagedQuery q);
}
