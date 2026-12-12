using LinkWin.Service;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Serv.Base.Base;

public partial interface ICsReceiverService : IService
{
    Task<CsReceiverDto?> GetAsync(long id);
    Task<PagedResult<CsReceiverDto>> PageAsync(CsReceiverQueryDto q);
    Task<long> CreateAsync(CsReceiverCreateDto dto);
    Task UpdateAsync(long id, CsReceiverUpdateDto dto);
    Task DeleteAsync(long id);
}
