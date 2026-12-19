using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IConsigneeNoService : IService
{
    Task<ConsigneeNoDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<ConsigneeNoDto>> PageAsync(ConsigneeNoQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(ConsigneeNoCreateDto dto);
    Task UpdateAsync(int id, ConsigneeNoUpdateDto dto);
    Task DeleteAsync(int id);
    Task BindFileAsync(int id, ConsigneeFileBindDto dto);
}
