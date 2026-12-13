using LinkWin.Service;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Serv.Base.Base;

public partial interface IConsigneeService : IService
{
    Task<ConsigneeDto?> GetAsync(long id);
    Task<PagedResult<ConsigneeDto>> PageAsync(ConsigneeQueryDto q);
    Task<long> CreateAsync(ConsigneeCreateDto dto);
    Task UpdateAsync(long id, ConsigneeUpdateDto dto);
    Task DeleteAsync(long id);
    Task BindFileAsync(long fileId, ConsigneeFileBindDto dto);
}
