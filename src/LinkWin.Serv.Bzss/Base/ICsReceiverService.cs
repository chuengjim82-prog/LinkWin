using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface ICsReceiverService : IService
{
    Task<CsReceiverDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<CsReceiverDto>> PageAsync(CsReceiverQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(CsReceiverCreateDto dto);
    Task UpdateAsync(int id, CsReceiverUpdateDto dto);
    Task DeleteAsync(int id);
}
