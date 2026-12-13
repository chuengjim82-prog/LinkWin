using LinkWin.Service;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Serv.Base.Base;

public interface ISuppCustPortService : IService
{
    Task<PagedResult<SuppCustPortDto>> PageAsync(SuppCustPortQueryDto q);
}
