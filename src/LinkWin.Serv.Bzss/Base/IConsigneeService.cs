using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IConsigneeService : IService
{
    Task<ConsigneeDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<ConsigneeDto>> PageAsync(ConsigneeQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(ConsigneeCreateDto dto);
    Task UpdateAsync(long id, ConsigneeUpdateDto dto);
    Task DeleteAsync(long id);
    Task BindFileAsync(long fileId, ConsigneeFileBindDto dto);
}
