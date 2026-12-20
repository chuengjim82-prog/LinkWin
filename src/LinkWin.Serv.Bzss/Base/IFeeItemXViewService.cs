using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IFeeItemXViewService : IService
{
    Task<PagedResult<FeeItemChoiceDto>> ChoicesAsync(PagedQuery q, CancellationToken ct);
    Task<FeeItemXViewDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<FeeItemXViewDto>> PageAsync(FeeItemXQueryDto q, CancellationToken ct = default);
}
