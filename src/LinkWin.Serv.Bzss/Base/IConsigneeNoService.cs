using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IConsigneeNoService : IService
{
    Task<ConsigneeNoDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<ConsigneeNoDto>> PageAsync(ConsigneeNoQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(ConsigneeNoCreateDto dto);
    Task UpdateAsync(long id, ConsigneeNoUpdateDto dto);
    Task DeleteAsync(long id);
    Task BindFileAsync(long id, ConsigneeFileBindDto dto);
}
