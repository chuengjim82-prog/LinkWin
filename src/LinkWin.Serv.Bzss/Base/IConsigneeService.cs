using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IConsigneeService : IService
{
    Task<ConsigneeDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<ConsigneeDto>> PageAsync(ConsigneeQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(ConsigneeCreateDto dto);
    Task UpdateAsync(int id, ConsigneeUpdateDto dto);
    Task DeleteAsync(int id);
    Task BindFileAsync(int fileId, ConsigneeFileBindDto dto);
}
