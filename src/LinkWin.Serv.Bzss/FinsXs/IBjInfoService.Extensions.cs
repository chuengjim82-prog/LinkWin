using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsXs;

namespace LinkWin.Serv.Bzss.FinsXs;

public partial interface IBjInfoService
{
    Task<PagedResult<BjInfoDto>> SearchAsync(BjInfoSearchDto q, CancellationToken ct = default);
}
