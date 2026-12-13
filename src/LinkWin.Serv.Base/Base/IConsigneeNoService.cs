using LinkWin.Service;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Serv.Base.Base;

public partial interface IConsigneeNoService : IService
{
    Task<ConsigneeNoDto?> GetAsync(long id);
    Task<PagedResult<ConsigneeNoDto>> PageAsync(ConsigneeNoQueryDto q);
    Task<long> CreateAsync(ConsigneeNoCreateDto dto);
    Task UpdateAsync(long id, ConsigneeNoUpdateDto dto);
    Task DeleteAsync(long id);
    Task BindFileAsync(long id, ConsigneeFileBindDto dto);
}
