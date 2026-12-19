using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public interface ISuppCustPortService : IService
{
    Task<PagedResult<SuppCustPortDto>> PageAsync(SuppCustPortQueryDto q, CancellationToken ct = default);
}
