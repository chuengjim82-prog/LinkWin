using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsCg;

namespace LinkWin.Serv.Bzss.FinsCg;

public partial interface IBjInfoService
{
    Task<PagedResult<BjInfoDto>> SearchAsync(BjInfoSearchDto q, CancellationToken ct = default);
}
